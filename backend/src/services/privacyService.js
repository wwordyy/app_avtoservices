import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';
import { CLIENT_PII, decryptFields, decryptPii, encryptPii, presentFields } from '../utils/pii.js';
import { isAccountActive, recentLoginIds } from './monitoringService.js';

function presentClient(client, { decrypt = false, active = false } = {}) {
  const reveal = decrypt || active;
  const fields = presentFields(client, CLIENT_PII, { decrypt: reveal });
  const fullName = decryptPii(client.fullName);
  return {
    id: client.id,
    fullName: reveal ? fullName : encryptPii(fullName, 'fullName'),
    phone: fields.phone,
    email: fields.email,
    decrypted: reveal,
    active,
    bannedAt: client.bannedAt,
    banReason: client.banReason,
    hasOrders: client.cars.some((car) => car.workOrders.length > 0),
  };
}

async function presentWithActivity(clients, { decrypt = false } = {}) {
  const list = Array.isArray(clients) ? clients : [clients];
  const recent = await recentLoginIds('clientId');
  const presented = list.map((client) =>
    presentClient(client, { decrypt, active: isAccountActive(client, recent) }),
  );
  return Array.isArray(clients) ? presented : presented[0];
}

const clientSelect = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  bannedAt: true,
  banReason: true,
  cars: { select: { id: true, workOrders: { select: { id: true }, take: 1 } } },
};

export async function getClient(id) {
  const client = await prisma.client.findUnique({ where: { id }, select: clientSelect });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }
  return presentClient(client);
}

export async function presentDecrypted(id) {
  const client = await prisma.client.findUnique({ where: { id }, select: clientSelect });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }
  return presentWithActivity(client, { decrypt: true });
}

export async function findClients(q) {
  const query = typeof q === 'string' ? q.trim() : '';
  const clients = await prisma.client.findMany({
    select: clientSelect,
    orderBy: { id: 'asc' },
    take: 200,
  });
  if (query.length < 3) {
    return presentWithActivity(clients);
  }
  const phone = query.replace(/[\s()-]/g, '');
  const needle = query.toLowerCase();
  const matched = clients
    .filter((client) => {
      const fullName = (decryptPii(client.fullName) || '').toLowerCase();
      const storedPhone = (decryptPii(client.phone) || '').replace(/[\s()-]/g, '');
      const email = (decryptPii(client.email) || '').toLowerCase();
      return fullName.includes(needle) || storedPhone.includes(phone) || email.includes(needle);
    })
    .slice(0, 50);
  return presentWithActivity(matched);
}

export async function ban(id, reason) {
  const client = await prisma.client.findUnique({ where: { id }, select: clientSelect });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }
  if (client.bannedAt) {
    throw new HttpError(409, 'Клиент уже заблокирован');
  }
  const updated = await prisma.client.update({
    where: { id },
    data: { bannedAt: new Date(), banReason: reason },
    select: clientSelect,
  });
  logger.info('Клиент заблокирован', { id });
  return presentWithActivity(updated);
}

export async function unban(id) {
  const client = await prisma.client.findUnique({ where: { id }, select: clientSelect });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }
  if (!client.bannedAt) {
    throw new HttpError(409, 'Клиент не заблокирован');
  }
  const updated = await prisma.client.update({
    where: { id },
    data: { bannedAt: null, banReason: null },
    select: clientSelect,
  });
  logger.info('Клиент разблокирован', { id });
  return presentWithActivity(updated);
}

export async function forgetClient(id) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: { cars: { include: { workOrders: { select: { id: true } } } } },
  });
  if (!client) {
    throw new HttpError(404, 'Клиент не найден');
  }

  const hasOrders = client.cars.some((car) => car.workOrders.length > 0);
  const snapshot = {
    fullName: decryptPii(client.fullName),
    ...decryptFields({ phone: client.phone, email: client.email }, CLIENT_PII),
    bannedAt: client.bannedAt,
    banReason: client.banReason,
  };

  if (hasOrders) {
    throw new HttpError(409, 'Нельзя удалить: у клиента есть заказ-наряды. Заблокируйте учётную запись');
  }

  await prisma.$transaction(async (tx) => {
    await tx.auditLog.deleteMany({ where: { clientId: id } });
    await tx.car.deleteMany({ where: { clientId: id } });
    await tx.client.delete({ where: { id } });
  });
  logger.info('Клиент удалён', { id });
  return { action: 'delete', id, oldValue: snapshot };
}
