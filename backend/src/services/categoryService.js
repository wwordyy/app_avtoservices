import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';

export function getAll() {
  return prisma.serviceCategory.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { services: true } } },
  });
}

export async function getById(id) {
  const category = await prisma.serviceCategory.findUnique({ where: { id } });
  if (!category) {
    throw new HttpError(404, 'Категория не найдена');
  }
  return category;
}

export function create({ name }) {
  return prisma.serviceCategory.create({ data: { name } });
}

export async function update(id, { name }) {
  await getById(id);
  return prisma.serviceCategory.update({ where: { id }, data: { name } });
}

export async function remove(id) {
  const category = await getById(id);
  const services = await prisma.service.count({ where: { categoryId: id } });
  if (services > 0) {
    throw new HttpError(409, 'Нельзя удалить категорию: в ней есть услуги');
  }
  await prisma.serviceCategory.delete({ where: { id } });
  return category;
}
