import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';

export const BAY_STATUS = Object.freeze({
  FREE: 'свободен',
  BUSY: 'занят',
});

export function getAll() {
  return prisma.serviceBay.findMany({ orderBy: { name: 'asc' } });
}

export async function getById(id) {
  const bay = await prisma.serviceBay.findUnique({ where: { id } });
  if (!bay) {
    throw new HttpError(404, 'Пост не найден');
  }
  return bay;
}

export function create({ name }) {
  return prisma.serviceBay.create({ data: { name } });
}

export async function update(id, { name }) {
  await getById(id);
  return prisma.serviceBay.update({ where: { id }, data: { name } });
}

export async function remove(id) {
  const bay = await getById(id);
  try {
    await prisma.serviceBay.delete({ where: { id } });
  } catch (err) {
    if (err.code === 'P2003') {
      throw new HttpError(409, 'Нельзя удалить пост: он используется в заказ-нарядах');
    }
    throw err;
  }
  return bay;
}
