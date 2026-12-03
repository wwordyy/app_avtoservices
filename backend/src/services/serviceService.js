import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';

function present(service) {
  return {
    id: service.id,
    name: service.name,
    normHours: Number(service.normHours),
    price: Number(service.price),
    categoryId: service.categoryId,
    category: service.category ?? undefined,
  };
}

const withCategory = { include: { category: true } };

export async function getAll() {
  const rows = await prisma.service.findMany({
    ...withCategory,
    orderBy: { name: 'asc' },
  });
  return rows.map(present);
}

export async function getById(id) {
  const service = await prisma.service.findUnique({ where: { id }, ...withCategory });
  if (!service) {
    throw new HttpError(404, 'Услуга не найдена');
  }
  return present(service);
}

async function ensureCategory(categoryId) {
  const category = await prisma.serviceCategory.findUnique({ where: { id: categoryId } });
  if (!category) {
    throw new HttpError(400, 'Категория не найдена');
  }
}

export async function create({ name, normHours, price, categoryId }) {
  await ensureCategory(categoryId);
  const service = await prisma.service.create({
    data: { name, normHours, price, categoryId },
    ...withCategory,
  });
  return present(service);
}

export async function update(id, { name, normHours, price, categoryId }) {
  await getById(id);
  await ensureCategory(categoryId);
  const service = await prisma.service.update({
    where: { id },
    data: { name, normHours, price, categoryId },
    ...withCategory,
  });
  return present(service);
}

export async function remove(id) {
  const service = await getById(id);
  try {
    await prisma.service.delete({ where: { id } });
  } catch (err) {
    if (err.code === 'P2003') {
      throw new HttpError(409, 'Нельзя удалить услугу: она есть в заказ-нарядах');
    }
    throw err;
  }
  return service;
}
