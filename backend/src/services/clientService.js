import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { generateTempPassword, hashPassword } from '../utils/password.js';
import { CLIENT_PII, decryptFields, decryptPii } from '../utils/pii.js';

const clientCard = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  theme: true,
  createdAt: true,
};

const carPreview = {
  id: true,
  vin: true,
  plateNumber: true,
  makeModel: true,
  mileage: true,
  photoUrl: true,
};

function presentClient(client) {
  return { ...client, ...decryptFields(client, CLIENT_PII) };
}

function matchesQuery(client, query) {
  const needle = query.toLowerCase();
  const phone = query.replace(/[\s()-]/g, '');
  const fullName = decryptPii(client.fullName) || '';
  const storedPhone = decryptPii(client.phone) || '';
  const email = decryptPii(client.email) || '';
  return (
    fullName.toLowerCase().includes(needle) ||
    storedPhone.replace(/[\s()-]/g, '').includes(phone) ||
    email.toLowerCase().includes(needle)
  );
}

function storedLookup({ phone, email }) {
  return [...new Set([phone, email].filter(Boolean))];
}

async function assertUnique({ phone, email, excludeId }) {
  const values = storedLookup({ phone, email });
  const existing = await prisma.client.findFirst({
    where: {
      OR: [{ phone: { in: values } }, { email: { in: values } }],
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { phone: true, email: true },
  });
  if (existing) {
    const storedPhone = decryptPii(existing.phone);
    const field = storedPhone === phone || existing.phone === phone ? 'телефоном' : 'email';
    throw new HttpError(409, `Клиент с таким ${field} уже зарегистрирован`);
  }
}

export async function getAll(q) {
  const query = typeof q === 'string' ? q.trim() : '';
  const rows = await prisma.client.findMany({
    select: { ...clientCard, _count: { select: { cars: true } } },
    orderBy: { id: 'asc' },
    take: 300,
  });
  const items = rows.map((row) => presentClient(row));
  if (!query) return items;
  return items.filter((_, index) => matchesQuery(rows[index], query));
}

export async function getById(id) {
  const client = await prisma.client.findUnique({
    where: { id },
    select: { ...clientCard, cars: { select: carPreview, orderBy: { id: 'asc' } } },
  });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }
  return presentClient(client);
}

export async function create({ fullName, phone, email, personalDataConsent }) {
  if (!personalDataConsent) {
    throw new HttpError(400, 'Нужно согласие клиента на обработку персональных данных');
  }
  await assertUnique({ phone, email });
  const tempPassword = generateTempPassword();
  const client = await prisma.client.create({
    data: {
      fullName,
      phone,
      email: email || null,
      passwordHash: await hashPassword(tempPassword),
      mustChangePassword: true,
      pdConsentAt: new Date(),
    },
    select: clientCard,
  });
  return { ...presentClient(client), tempPassword };
}

export async function update(id, { fullName, phone, email }) {
  await getById(id);
  await assertUnique({ phone, email, excludeId: id });
  const client = await prisma.client.update({
    where: { id },
    data: { fullName, phone, email: email || null },
    select: clientCard,
  });
  return presentClient(client);
}

export async function resetPassword(id) {
  await getById(id);
  const tempPassword = generateTempPassword();
  await prisma.client.update({
    where: { id },
    data: { passwordHash: await hashPassword(tempPassword), mustChangePassword: true },
  });
  return { tempPassword };
}
