import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';

export function getAll() {
  return prisma.supplier.findMany({ orderBy: { name: 'asc' } });
}

export async function getById(id) {
  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) {
    throw new HttpError(404, 'Поставщик не найден');
  }
  return supplier;
}

export function create({ name, contactName, phone }) {
  return prisma.supplier.create({
    data: { name, contactName: contactName || null, phone: phone || null },
  });
}

export async function update(id, { name, contactName, phone }) {
  await getById(id);
  return prisma.supplier.update({
    where: { id },
    data: { name, contactName: contactName || null, phone: phone || null },
  });
}

export async function remove(id) {
  const supplier = await getById(id);
  try {
    await prisma.supplier.delete({ where: { id } });
  } catch (err) {
    if (err.code === 'P2003') {
      throw new HttpError(409, 'Нельзя удалить поставщика: есть заказы');
    }
    throw err;
  }
  return supplier;
}
