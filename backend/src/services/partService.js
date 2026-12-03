import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { OPEN_STATUSES } from '../utils/workOrderStatus.js';

function present(part) {
  const freeQty = part.stockQty - part.reservedQty;
  return {
    id: part.id,
    article: part.article,
    name: part.name,
    unit: part.unit,
    stockQty: part.stockQty,
    reservedQty: part.reservedQty,
    minStock: part.minStock,
    price: Number(part.price),
    freeQty,
    low: freeQty < part.minStock,
  };
}

export async function getAll() {
  const rows = await prisma.part.findMany({ orderBy: { name: 'asc' } });
  return rows.map(present);
}

export async function getById(id) {
  const part = await prisma.part.findUnique({ where: { id } });
  if (!part) {
    throw new HttpError(404, 'Запчасть не найдена');
  }
  return present(part);
}

export async function getShortage() {
  const [parts, waiting] = await Promise.all([
    prisma.part.findMany({ orderBy: { name: 'asc' } }),
    prisma.workOrderItem.findMany({
      where: {
        partId: { not: null },
        isReserved: false,
        workOrder: { status: { in: OPEN_STATUSES } },
      },
      include: {
        part: true,
        workOrder: {
          select: {
            id: true,
            status: true,
            car: { select: { makeModel: true, plateNumber: true } },
          },
        },
      },
      orderBy: { id: 'asc' },
    }),
  ]);

  return {
    lowStock: parts.filter((part) => part.stockQty - part.reservedQty < part.minStock).map(present),
    waiting: waiting.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      workOrderId: item.workOrder.id,
      status: item.workOrder.status,
      car: item.workOrder.car,
      part: present(item.part),
    })),
  };
}

export async function create({ article, name, unit, stockQty, minStock, price }) {
  const part = await prisma.part.create({
    data: { article, name, unit, stockQty, minStock, price },
  });
  return present(part);
}

export async function update(id, { article, name, unit, stockQty, minStock, price }) {
  const current = await prisma.part.findUnique({ where: { id } });
  if (!current) {
    throw new HttpError(404, 'Запчасть не найдена');
  }
  if (stockQty < current.reservedQty) {
    throw new HttpError(409, 'Остаток не может быть меньше резерва');
  }
  const part = await prisma.part.update({
    where: { id },
    data: { article, name, unit, stockQty, minStock, price },
  });
  return present(part);
}

export async function remove(id) {
  const part = await getById(id);
  try {
    await prisma.part.delete({ where: { id } });
  } catch (err) {
    if (err.code === 'P2003') {
      throw new HttpError(409, 'Нельзя удалить запчасть: есть заказ-наряды или заказы поставщику');
    }
    throw err;
  }
  return part;
}
