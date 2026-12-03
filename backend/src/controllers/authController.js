import * as authService from '../services/authService.js';
import { TOKEN_COOKIE, getTokenExpiry, verifyToken } from '../utils/jwt.js';
import { writeAudit } from '../services/auditService.js';
import { logger } from '../utils/logger.js';
import { ACCOUNT_TYPES } from '../utils/roles.js';

function setTokenCookie(res, token) {
  res.cookie(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: getTokenExpiry(token),
  });
}

export async function register(req, res) {
  const { fullName, phone, password } = req.body;
  const email = req.body.email || null;

  const account = await authService.registerClient({
    fullName,
    phone,
    email,
    password,
    personalDataConsent: req.body.personalDataConsent,
  });
  await writeAudit({
    req,
    clientId: account.id,
    action: 'register',
    entity: 'client',
    entityId: account.id,
    newValue: { fullName: account.fullName, phone: account.phone, email: account.email },
  });
  logger.info('Регистрация клиента', { id: account.id });
  res.status(201).json(account);
}

export async function loginClient(req, res) {
  const { token, account } = await authService.loginClient(req.body);
  setTokenCookie(res, token);
  await writeAudit({
    req,
    clientId: account.id,
    action: 'login',
    entity: 'client',
    entityId: account.id,
  });
  logger.info('Вход клиента', { id: account.id });
  res.json(account);
}

export async function loginStaff(req, res) {
  const { token, account } = await authService.loginStaff(req.body);
  setTokenCookie(res, token);
  await writeAudit({
    req,
    userId: account.id,
    action: 'login',
    entity: 'user',
    entityId: account.id,
  });
  logger.info('Вход сотрудника', { id: account.id, role: account.role });
  res.json(account);
}

export async function forgotPassword(req, res) {
  const result = await authService.forgotClientPassword(req.body);
  await writeAudit({
    req,
    clientId: result.id,
    action: 'reset_password',
    entity: 'client',
    entityId: result.id,
  });
  res.json({ tempPassword: result.tempPassword });
}

export async function logout(req, res) {
  const token = req.cookies?.[TOKEN_COOKIE];
  if (token) {
    try {
      const account = await authService.findAccount(verifyToken(token));
      if (account) {
        const isStaff = account.type === ACCOUNT_TYPES.STAFF;
        await writeAudit({
          req,
          userId: isStaff ? account.id : undefined,
          clientId: isStaff ? undefined : account.id,
          action: 'logout',
          entity: isStaff ? 'user' : 'client',
          entityId: account.id,
        });
        logger.info('Выход', { type: account.type, id: account.id });
      }
    } catch {
      // cookie уже недействителен — просто очищаем
    }
  }

  res.clearCookie(TOKEN_COOKIE, { httpOnly: true, sameSite: 'lax' });
  res.status(204).end();
}

export async function changePassword(req, res) {
  const account = await authService.changePassword({
    type: req.user.type,
    id: req.user.id,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  await writeAudit({
    req,
    userId: account.type === ACCOUNT_TYPES.STAFF ? account.id : undefined,
    clientId: account.type === ACCOUNT_TYPES.STAFF ? undefined : account.id,
    action: 'change_password',
    entity: account.type === ACCOUNT_TYPES.STAFF ? 'user' : 'client',
    entityId: account.id,
  });
  res.json(account);
}

export async function updateTheme(req, res) {
  const account = await authService.updateTheme({
    type: req.user.type,
    id: req.user.id,
    theme: req.body.theme,
  });
  res.json(account);
}

export function me(req, res) {
  res.json(req.user);
}
