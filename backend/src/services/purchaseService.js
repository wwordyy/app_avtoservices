import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { PO_STATUS } from '../utils/warehouseStatus.js';
import { OPEN_STATUSES } from '../utils/workOrderStatus.js';

const include = {
  part: true,
  supplier: true,
};

function present(order) {
  return {
    ...order,
    part: order.part
      ? {
          ...order.part,
          price: Number(order.part.price),
          freeQty: order.part.stockQty - order.part.reservedQty,
        }
      : order.part,
  };
}

export async function getAll() {
  const rows = await prisma.purchaseOrder.findMany({
    include,
    orderBy: { orderedAt: 'desc' },
  });
  return rows.map(present);
}

export async function getById(id) {
  const order = await prisma.purchaseOrder.findUnique({ where: { id }, include });
  if (!order) {
    throw new HttpError(404, 'Заказ поставщику не найден');
  }
  return present(order);
}

export async function create({ supplierId, partId, quantity }) {
  const [supplier, part] = await Promise.all([
    prisma.supplier.findUnique({ where: { id: supplierId }, select: { id: true } }),
    prisma.part.findUnique({ where: { id: partId }, select: { id: true } }),
  ]);
  if (!supplier) {
    throw new HttpError(404, 'Поставщик не найден');
  }
  if (!part) {
    throw new HttpError(404, 'Запчасть не найдена');
  }

  const order = await prisma.purchaseOrder.create({
    data: { supplierId, partId, quantity, status: PO_STATUS.ORDERED },
    include,
  });
  return present(order);
}

async function allocateWaiting(tx, partId) {
  const waiting = await tx.workOrderItem.findMany({
    where: {
      partId,
      isReserved: false,
      workOrder: { status: { in: OPEN_STATUSES } },
    },
    orderBy: { id: 'asc' },
  });

  for (const item of waiting) {
    const part = await tx.part.findUnique({ where: { id: partId } });
    const free = part.stockQty - part.reservedQty;
    if (free < item.quantity) continue;

    await tx.part.update({
      where: { id: partId },
      data: { reservedQty: { increment: item.quantity } },
    });
    await tx.workOrderItem.update({
      where: { id: item.id },
      data: { isReserved: true },
    });
  }
}

export async function receive(id) {
  const current = await getById(id);
  if (current.status !== PO_STATUS.ORDERED) {
    throw new HttpError(409, 'Принять можно только заказ со статусом «заказан»');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const taken = await tx.purchaseOrder.updateMany({
      where: { id, status: PO_STATUS.ORDERED },
      data: {
        status: PO_STATUS.RECEIVED,
        receivedQty: current.quantity,
        receivedAt: new Date(),
      },
    });
    if (taken.count !== 1) {
      throw new HttpError(409, 'Принять можно только заказ со статусом «заказан»');
    }

    await tx.part.update({
      where: { id: current.partId },
      data: { stockQty: { increment: current.quantity } },
    });
    await allocateWaiting(tx, current.partId);

    return tx.purchaseOrder.findUnique({ where: { id }, include });
  });

  return present(updated);
}

export async function cancel(id) {
  const current = await getById(id);
  if (current.status !== PO_STATUS.ORDERED) {
    throw new HttpError(409, 'Отменить можно только заказ со статусом «заказан»');
  }

  const updated = await prisma.purchaseOrder.update({
    where: { id },
    data: { status: PO_STATUS.CANCELLED },
    include,
  });
  return present(updated);
}
