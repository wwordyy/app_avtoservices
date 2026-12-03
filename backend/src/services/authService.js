import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { signToken } from '../utils/jwt.js';
import { ACCOUNT_TYPES, roleAccess } from '../utils/roles.js';
import { generateTempPassword, hashPassword, verifyPassword } from '../utils/password.js';
import { logger } from '../utils/logger.js';
import { CLIENT_PII, USER_PII, decryptFields, encryptPii } from '../utils/pii.js';

const INVALID_CREDENTIALS = 'Неверный логин или пароль';

const clientFields = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  theme: true,
  mustChangePassword: true,
  bannedAt: true,
  banReason: true,
  createdAt: true,
};

const staffFields = {
  id: true,
  fullName: true,
  login: true,
  theme: true,
  mustChangePassword: true,
  bannedAt: true,
  banReason: true,
  createdAt: true,
  role: { select: { name: true, access: true } },
};

export function bannedMessage(reason) {
  const text = typeof reason === 'string' ? reason.trim() : '';
  return text
    ? `Учётная запись заблокирована. Причина: ${text}`
    : 'Учётная запись заблокирована';
}

const toClientAccount = (client) => ({
  ...decryptFields(client, CLIENT_PII),
  type: ACCOUNT_TYPES.CLIENT,
});

const toStaffAccount = ({ role, ...user }) => ({
  ...decryptFields(user, USER_PII),
  role: roleAccess(role),
  roleTitle: role.name,
  type: ACCOUNT_TYPES.STAFF,
});

function lookupValues(plain, field) {
  return [...new Set([plain, encryptPii(plain, field)].filter(Boolean))];
}

function clientLoginValues(login) {
  const isEmail = login.includes('@');
  const value = isEmail ? login.toLowerCase() : login;
  return { isEmail, values: lookupValues(value, isEmail ? 'email' : 'phone') };
}

export async function registerClient({ fullName, phone, email, password, personalDataConsent }) {
  if (!personalDataConsent) {
    throw new HttpError(400, 'Нужно согласие на обработку персональных данных');
  }
  const existing = await prisma.client.findFirst({
    where: {
      OR: [
        { phone: { in: lookupValues(phone, 'phone') } },
        ...(email ? [{ email: { in: lookupValues(email, 'email') } }] : []),
      ],
    },
    select: { phone: true },
  });

  if (existing) {
    throw new HttpError(409, `Клиент с таким ${existing.phone === phone ? 'телефоном' : 'email'} уже зарегистрирован`);
  }

  const client = await prisma.client.create({
    data: { fullName, phone, email, passwordHash: await hashPassword(password), pdConsentAt: new Date() },
    select: clientFields,
  });
  return toClientAccount(client);
}

export async function loginClient({ login, password }) {
  const { isEmail, values } = await clientLoginValues(login);
  const client = await prisma.client.findFirst({
    where: isEmail ? { email: { in: values } } : { phone: { in: values } },
    select: { ...clientFields, passwordHash: true },
  });

  if (!client || !(await verifyPassword(password, client.passwordHash))) {
    logger.warn('Неудачный вход клиента', { login });
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  if (client.bannedAt) {
    logger.warn('Вход заблокированного клиента', { login });
    throw new HttpError(403, bannedMessage(client.banReason));
  }

  const { passwordHash: _, ...account } = client;
  const token = signToken({ sub: client.id, type: ACCOUNT_TYPES.CLIENT });
  return { token, account: toClientAccount(account) };
}

export async function forgotClientPassword({ login }) {
  const { isEmail, values } = clientLoginValues(login);
  const client = await prisma.client.findFirst({
    where: isEmail ? { email: { in: values } } : { phone: { in: values } },
    select: { id: true, bannedAt: true, banReason: true },
  });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }
  if (client.bannedAt) {
    throw new HttpError(403, bannedMessage(client.banReason));
  }

  const tempPassword = generateTempPassword();
  await prisma.client.update({
    where: { id: client.id },
    data: { passwordHash: await hashPassword(tempPassword), mustChangePassword: true },
  });
  logger.info('Сброс пароля клиента', { id: client.id });
  return { id: client.id, tempPassword };
}

export async function loginStaff({ login, password }) {
  const user = await prisma.user.findUnique({
    where: { login },
    select: { ...staffFields, passwordHash: true },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    logger.warn('Неудачный вход сотрудника', { login });
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  if (user.bannedAt) {
    logger.warn('Вход заблокированного сотрудника', { login });
    throw new HttpError(403, bannedMessage(user.banReason));
  }

  const { passwordHash: _, ...account } = user;
  const token = signToken({ sub: user.id, type: ACCOUNT_TYPES.STAFF });
  return { token, account: toStaffAccount(account) };
}

export async function changePassword({ type, id, currentPassword, newPassword }) {
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'Новый пароль должен отличаться от текущего');
  }

  if (type === ACCOUNT_TYPES.STAFF) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { ...staffFields, passwordHash: true },
    });
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new HttpError(400, 'Неверный текущий пароль');
    }
    const { passwordHash: _, ...account } = await prisma.user.update({
      where: { id },
      data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
      select: staffFields,
    });
    return toStaffAccount(account);
  }

  const client = await prisma.client.findUnique({
    where: { id },
    select: { ...clientFields, passwordHash: true },
  });
  if (!client || !(await verifyPassword(currentPassword, client.passwordHash))) {
    throw new HttpError(400, 'Неверный текущий пароль');
  }
  const { passwordHash: _, ...account } = await prisma.client.update({
    where: { id },
    data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
    select: clientFields,
  });
  return toClientAccount(account);
}

export async function updateTheme({ type, id, theme }) {
  if (theme !== 'light' && theme !== 'dark') {
    throw new HttpError(400, 'Тема: light или dark');
  }
  if (type === ACCOUNT_TYPES.STAFF) {
    const account = await prisma.user.update({
      where: { id },
      data: { theme },
      select: staffFields,
    });
    return toStaffAccount(account);
  }
  const account = await prisma.client.update({
    where: { id },
    data: { theme },
    select: clientFields,
  });
  return toClientAccount(account);
}

export async function findAccount({ sub, type }) {
  
  if (type === ACCOUNT_TYPES.STAFF) {
    const user = await prisma.user.findUnique({ where: { id: sub }, select: staffFields });
    return user && toStaffAccount(user);
  }


  if (type === ACCOUNT_TYPES.CLIENT) {
    const client = await prisma.client.findUnique({ where: { id: sub }, select: clientFields });
    return client && toClientAccount(client);
  }
  return null;
}
