import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { ACCOUNT_TYPES, ROLES } from '../utils/roles.js';
import { APPROVAL_ROW_STATUS, ESTIMATE_STATUSES, OPEN_STATUSES, WO_APPROVAL_STATUS, WO_STATUS } from '../utils/workOrderStatus.js';
import { CLIENT_PII, USER_PII, decryptFields } from '../utils/pii.js';
import * as carService from './carService.js';
import { BAY_STATUS } from './bayService.js';
import { logger } from '../utils/logger.js';
import { actFileName, writeActPdf } from '../utils/actPdf.js';
import { receiptFileName, writeReceiptPdf } from '../utils/receiptPdf.js';
import { deleteStoredFile, readStoredFile } from './fileStore.js';

function presentItem(item) {
  return {
    ...item,
    price: Number(item.price),
  };
}

function itemKey(item) {
  return `${item.serviceId ?? ''}:${item.partId ?? ''}:${item.quantity}:${Number(item.price)}`;
}

function extraPending(order) {
  if (order.status !== WO_STATUS.IN_PROGRESS) return false;
  const approved = (order.approvals ?? []).find((row) => row.status === APPROVAL_ROW_STATUS.APPROVED);
  if (!approved) return false;
  const snapshot = new Set((approved.itemsSnapshot ?? []).map(itemKey));
  const current = (order.items ?? []).map(itemKey);
  if (current.length !== snapshot.size) return true;
  return current.some((key) => !snapshot.has(key));
}

function present(order) {
  const { approvals, ...rest } = order;
  const approved = (order.approvals ?? []).find((row) => row.status === APPROVAL_ROW_STATUS.APPROVED);
  const approvedIds = new Set((approved?.itemsSnapshot ?? []).map((row) => row.id));
  const pending = extraPending(order);
  return {
    ...rest,
    discountPercent: Number(order.discountPercent),
    totalAmount: Number(order.totalAmount),
    extraPending: pending,
    payment: order.payment
      ? { ...order.payment, amount: Number(order.payment.amount) }
      : order.payment,
    items: (order.items ?? []).map((item) => ({
      ...presentItem(item),
      isExtra: pending && !approvedIds.has(item.id),
    })),
    car: order.car
      ? { ...order.car, client: order.car.client ? decryptFields(order.car.client, CLIENT_PII) : order.car.client }
      : order.car,
    mechanic: order.mechanic
      ? {
          ...order.mechanic,
          user: order.mechanic.user ? decryptFields(order.mechanic.user, USER_PII) : order.mechanic.user,
        }
      : order.mechanic,
  };
}

const include = {
  car: {
    include: {
      client: { select: { id: true, fullName: true, phone: true } },
    },
  },
  mechanic: { include: { user: { select: { id: true, fullName: true } } } },
  bay: true,
  items: {
    include: {
      service: { select: { id: true, name: true } },
      part: { select: { id: true, name: true, article: true, unit: true } },
    },
    orderBy: { id: 'asc' },
  },
  approvals: { orderBy: { version: 'desc' }, take: 5 },
  payment: true,
};

function itemsTotal(items) {
  return items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
}

async function reload(id) {
  return present(await prisma.workOrder.findUnique({ where: { id }, include }));
}

function assertEstimate(order) {
  if (!ESTIMATE_STATUSES.includes(order.status)) {
    throw new HttpError(409, 'Смету можно менять только до отправки клиенту');
  }
}

async function visibilityWhere(actor) {
  if (actor.type === ACCOUNT_TYPES.CLIENT) {
    return { car: { clientId: actor.id } };
  }
  if (actor.role === ROLES.MECHANIC) {
    const mechanic = await prisma.mechanic.findUnique({
      where: { userId: actor.id },
      select: { id: true },
    });
    return { mechanicId: mechanic?.id ?? 0 };
  }
  return {};
}

export async function getAll(actor, { status, open } = {}) {
  const where = {
    ...(await visibilityWhere(actor)),
    ...(status ? { status } : {}),
    ...(open ? { status: { in: OPEN_STATUSES } } : {}),
  };
  const rows = await prisma.workOrder.findMany({
    where,
    include,
    orderBy: { scheduledAt: 'desc' },
  });
  return rows.map(present);
}

export async function getById(id, actor) {
  const order = await prisma.workOrder.findUnique({ where: { id }, include });
  if (!order) {
    throw new HttpError(404, 'Заказ-наряд не найден');
  }
  if (actor.type === ACCOUNT_TYPES.CLIENT && order.car.clientId !== actor.id) {
    throw new HttpError(404, 'Заказ-наряд не найден');
  }
  if (actor.role === ROLES.MECHANIC) {
    const where = await visibilityWhere(actor);
    if (order.mechanicId !== where.mechanicId) {
      throw new HttpError(404, 'Заказ-наряд не найден');
    }
  }
  return present(order);
}

export async function create(actor, { carId, scheduledAt, complaint }) {
  await carService.getById(carId, actor);
  const order = await prisma.workOrder.create({
    data: {
      carId,
      scheduledAt,
      complaint,
      status: WO_STATUS.BOOKED,
    },
    include,
  });
  return present(order);
}

function startOfDay(offset = 0) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

export async function getToStart(actor) {
  if (actor.role !== ROLES.MECHANIC) {
    throw new HttpError(403, 'Доступно только механику');
  }

  const rows = await prisma.workOrder.findMany({
    where: {
      ...(await visibilityWhere(actor)),
      status: WO_STATUS.IN_PROGRESS,
    },
    include,
    orderBy: { scheduledAt: 'asc' },
  });
  return rows.map(present);
}

export async function getOverdue(actor) {
  const rows = await prisma.workOrder.findMany({
    where: {
      ...(await visibilityWhere(actor)),
      status: WO_STATUS.BOOKED,
      scheduledAt: { lt: startOfDay() },
    },
    include,
    orderBy: { scheduledAt: 'asc' },
  });
  return rows.map(present);
}

export async function getClientNotices(actor) {
  if (actor.type !== ACCOUNT_TYPES.CLIENT) {
    throw new HttpError(403, 'Доступно только клиентам');
  }

  const [estimates, visits] = await Promise.all([
    prisma.workOrder.findMany({
      where: {
        ...(await visibilityWhere(actor)),
        status: WO_STATUS.APPROVAL,
      },
      include,
      orderBy: { scheduledAt: 'asc' },
    }),
    prisma.workOrder.findMany({
      where: {
        ...(await visibilityWhere(actor)),
        status: WO_STATUS.BOOKED,
        scheduledAt: { gte: startOfDay(), lt: startOfDay(2) },
      },
      include,
      orderBy: { scheduledAt: 'asc' },
    }),
  ]);

  return {
    estimates: estimates.map(present),
    visits: visits.map(present),
  };
}

export async function getAcceptOptions() {
  const [mechanics, bays] = await Promise.all([
    prisma.mechanic.findMany({
      include: {
        user: { select: { id: true, fullName: true } },
        workOrders: {
          where: { status: { in: OPEN_STATUSES } },
          select: { id: true },
        },
      },
    }),
    prisma.serviceBay.findMany({
      where: { status: BAY_STATUS.FREE },
      orderBy: { name: 'asc' },
    }),
  ]);

  const list = mechanics
    .map((mechanic) => ({
      id: mechanic.id,
      fullName: decryptFields(mechanic.user, USER_PII).fullName,
      specialization: mechanic.specialization,
      openOrders: mechanic.workOrders.length,
    }))
    .sort((a, b) => a.openOrders - b.openOrders || a.id - b.id);

  return {
    suggestedMechanicId: list[0]?.id ?? null,
    suggestedBayId: bays[0]?.id ?? null,
    mechanics: list,
    bays,
  };
}

export async function accept(id, actor, { mechanicId, bayId }) {
  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.BOOKED) {
    throw new HttpError(409, 'Принять можно только запись со статусом «записан»');
  }

  const mechanic = await prisma.mechanic.findUnique({
    where: { id: mechanicId },
    select: { id: true },
  });
  if (!mechanic) {
    throw new HttpError(404, 'Механик не найден');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const taken = await tx.serviceBay.updateMany({
      where: { id: bayId, status: BAY_STATUS.FREE },
      data: { status: BAY_STATUS.BUSY },
    });
    if (taken.count !== 1) {
      throw new HttpError(409, 'Нет свободного поста. Перенесите визит на другое время');
    }

    const accepted = await tx.workOrder.updateMany({
      where: { id, status: WO_STATUS.BOOKED },
      data: {
        mechanicId,
        bayId,
        status: WO_STATUS.ACCEPTED,
      },
    });
    if (accepted.count !== 1) {
      throw new HttpError(409, 'Принять можно только запись со статусом «записан»');
    }

    return tx.workOrder.findUnique({ where: { id }, include });
  });

  return present(updated);
}

export async function cancel(id, actor) {
  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.BOOKED) {
    throw new HttpError(409, 'Отменить можно только запись со статусом «записан»');
  }

  const updated = await prisma.workOrder.update({
    where: { id },
    data: { status: WO_STATUS.CANCELLED },
    include,
  });
  return present(updated);
}

export async function reschedule(id, actor, { scheduledAt }) {
  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.BOOKED) {
    throw new HttpError(409, 'Перенести можно только запись со статусом «записан»');
  }

  const updated = await prisma.workOrder.update({
    where: { id },
    data: { scheduledAt },
    include,
  });
  return present(updated);
}

export async function addItem(id, actor, { serviceId, partId, quantity }) {
  const current = await getById(id, actor);
  if (actor.role === ROLES.MECHANIC) {
    if (current.status !== WO_STATUS.IN_PROGRESS) {
      throw new HttpError(409, 'Дополнительные работы можно добавить, когда наряд в работе');
    }
  } else {
    assertEstimate(current);
  }

  if (partId) {
    if (actor.role !== ROLES.MECHANIC) {
      throw new HttpError(409, 'Запчасти добавляет механик');
    }
    const part = await prisma.part.findUnique({ where: { id: partId } });
    if (!part) {
      throw new HttpError(404, 'Запчасть не найдена');
    }
    const freeQty = part.stockQty - part.reservedQty;
    if (freeQty > 0 && quantity > freeQty) {
      throw new HttpError(409, `На складе свободно только ${freeQty} ${part.unit}`);
    }
    await prisma.workOrderItem.create({
      data: {
        workOrderId: id,
        partId,
        quantity,
        price: part.price,
      },
    });
  } else {
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) {
      throw new HttpError(404, 'Услуга не найдена');
    }

    const singleQty = /диагностик/i.test(service.name);
    const qty = singleQty ? 1 : quantity;
    const existing = current.items.find((item) => item.serviceId === serviceId);
    if (existing && singleQty) {
      throw new HttpError(409, 'Диагностика уже есть в смете');
    }
    if (existing) {
      await prisma.workOrderItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + qty },
      });
    } else {
      await prisma.workOrderItem.create({
        data: {
          workOrderId: id,
          serviceId,
          quantity: qty,
          price: service.price,
        },
      });
    }
  }

  const items = await prisma.workOrderItem.findMany({ where: { workOrderId: id } });
  await prisma.workOrder.update({
    where: { id },
    data: { totalAmount: itemsTotal(items) },
  });
  return reload(id);
}

export async function removeItem(id, itemId, actor) {
  const current = await getById(id, actor);
  if (actor.role === ROLES.MECHANIC) {
    if (current.status !== WO_STATUS.IN_PROGRESS) {
      throw new HttpError(409, 'Дополнительные работы можно менять, когда наряд в работе');
    }
    const approved = await prisma.workOrderApproval.findFirst({
      where: { workOrderId: id, status: APPROVAL_ROW_STATUS.APPROVED },
      orderBy: { version: 'desc' },
    });
    const snapshotIds = new Set((approved?.itemsSnapshot ?? []).map((row) => row.id));
    if (snapshotIds.has(itemId)) {
      throw new HttpError(409, 'Согласованные работы убрать нельзя');
    }
  } else {
    assertEstimate(current);
  }

  const item = current.items.find((row) => row.id === itemId);
  if (!item) {
    throw new HttpError(404, 'Позиция не найдена');
  }

  await prisma.workOrderItem.delete({ where: { id: itemId } });
  const items = await prisma.workOrderItem.findMany({ where: { workOrderId: id } });
  await prisma.workOrder.update({
    where: { id },
    data: { totalAmount: itemsTotal(items) },
  });
  return reload(id);
}

export async function sendApproval(id, actor) {
  const current = await getById(id, actor);
  if (actor.role === ROLES.MECHANIC) {
    if (current.status !== WO_STATUS.IN_PROGRESS) {
      throw new HttpError(409, 'Дополнительные работы отправляют из статуса «в работе»');
    }
    if (!current.extraPending) {
      throw new HttpError(409, 'Нет дополнительных работ');
    }
  } else {
    assertEstimate(current);
  }
  if (current.items.length === 0) {
    throw new HttpError(409, 'Добавьте хотя бы одну позицию');
  }

  const last = await prisma.workOrderApproval.findFirst({
    where: { workOrderId: id },
    orderBy: { version: 'desc' },
    select: { version: true },
  });

  await prisma.$transaction([
    prisma.workOrderApproval.create({
      data: {
        workOrderId: id,
        version: (last?.version ?? 0) + 1,
        totalAmount: current.totalAmount,
        itemsSnapshot: current.items.map((item) => ({
          id: item.id,
          serviceId: item.serviceId,
          partId: item.partId,
          name: item.service?.name ?? item.part?.name,
          quantity: item.quantity,
          price: Number(item.price),
        })),
        status: APPROVAL_ROW_STATUS.SENT,
      },
    }),
    prisma.workOrder.update({
      where: { id },
      data: {
        status: WO_STATUS.APPROVAL,
        approvalStatus: WO_APPROVAL_STATUS.WAITING,
        totalAmount: current.totalAmount,
      },
    }),
  ]);

  return reload(id);
}

export async function decide(id, actor, { approved }) {
  if (actor.type !== ACCOUNT_TYPES.CLIENT) {
    throw new HttpError(403, 'Решение по смете принимает клиент');
  }

  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.APPROVAL) {
    throw new HttpError(409, 'Смета не ожидает решения');
  }

  const [last, lastApproved] = await Promise.all([
    prisma.workOrderApproval.findFirst({
      where: { workOrderId: id, status: APPROVAL_ROW_STATUS.SENT },
      orderBy: { version: 'desc' },
    }),
    prisma.workOrderApproval.findFirst({
      where: { workOrderId: id, status: APPROVAL_ROW_STATUS.APPROVED },
      orderBy: { version: 'desc' },
    }),
  ]);
  if (!last) {
    throw new HttpError(409, 'Смета не отправлена');
  }

  if (approved || !lastApproved) {
    await prisma.$transaction([
      prisma.workOrderApproval.update({
        where: { id: last.id },
        data: {
          status: approved ? APPROVAL_ROW_STATUS.APPROVED : APPROVAL_ROW_STATUS.REJECTED,
          decidedAt: new Date(),
        },
      }),
      prisma.workOrder.update({
        where: { id },
        data: approved
          ? { status: WO_STATUS.IN_PROGRESS, approvalStatus: WO_APPROVAL_STATUS.APPROVED }
          : { status: WO_STATUS.ACCEPTED, approvalStatus: WO_APPROVAL_STATUS.REJECTED },
      }),
    ]);
    return reload(id);
  }

  const snapshot = Array.isArray(lastApproved.itemsSnapshot) ? lastApproved.itemsSnapshot : [];
  await prisma.$transaction(async (tx) => {
    await tx.workOrderApproval.update({
      where: { id: last.id },
      data: { status: APPROVAL_ROW_STATUS.REJECTED, decidedAt: new Date() },
    });
    await tx.workOrderItem.deleteMany({ where: { workOrderId: id } });
    for (const row of snapshot) {
      await tx.workOrderItem.create({
        data: {
          workOrderId: id,
          serviceId: row.serviceId ?? null,
          partId: row.partId ?? null,
          quantity: row.quantity,
          price: row.price,
        },
      });
    }
    const items = await tx.workOrderItem.findMany({ where: { workOrderId: id } });
    await tx.workOrder.update({
      where: { id },
      data: {
        status: WO_STATUS.IN_PROGRESS,
        approvalStatus: WO_APPROVAL_STATUS.APPROVED,
        totalAmount: itemsTotal(items),
      },
    });
  });

  return reload(id);
}

export async function markReady(id, actor) {
  if (actor.role !== ROLES.MECHANIC) {
    throw new HttpError(403, 'Готовность отмечает механик');
  }

  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.IN_PROGRESS) {
    throw new HttpError(409, 'Отметить готовым можно наряд в работе');
  }
  if (current.extraPending) {
    throw new HttpError(409, 'Сначала согласуйте дополнительные работы');
  }

  const updated = await prisma.workOrder.update({
    where: { id },
    data: { status: WO_STATUS.READY },
    include,
  });
  return present(updated);
}

export async function getUnpaid() {
  const rows = await prisma.workOrder.findMany({
    where: { status: WO_STATUS.READY, payment: { is: null } },
    include,
    orderBy: { scheduledAt: 'desc' },
  });
  return rows.map(present);
}

export async function pay(id, actor, { method }) {
  if (actor.role !== ROLES.ADMIN) {
    throw new HttpError(403, 'Оплату фиксирует администратор');
  }

  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.READY) {
    throw new HttpError(409, 'Оплатить можно наряд в статусе «готов»');
  }
  if (current.payment) {
    throw new HttpError(409, 'Оплата уже зафиксирована');
  }
  if (current.totalAmount <= 0) {
    throw new HttpError(409, 'Нет суммы к оплате');
  }

  const paidAt = new Date();
  const receiptOrder = {
    ...current,
    payment: { amount: current.totalAmount, method, paidAt },
  };

  try {
    await writeReceiptPdf(receiptOrder);
  } catch (err) {
    logger.error('Не удалось сформировать чек', { id, message: err.message });
    throw new HttpError(500, 'Не удалось сформировать чек');
  }

  try {
    await prisma.payment.create({
      data: {
        workOrderId: id,
        amount: current.totalAmount,
        method,
        paidAt,
        receiptFile: receiptFileName(id),
      },
    });
  } catch (err) {
    await deleteStoredFile(receiptFileName(id)).catch(() => {});
    if (err.code === 'P2002') {
      throw new HttpError(409, 'Оплата уже зафиксирована');
    }
    throw err;
  }

  return reload(id);
}

export async function close(id, actor) {
  if (actor.role !== ROLES.ADMIN) {
    throw new HttpError(403, 'Наряд закрывает администратор');
  }

  const current = await getById(id, actor);
  if (current.status !== WO_STATUS.READY) {
    throw new HttpError(409, 'Закрыть можно наряд в статусе «готов»');
  }
  if (current.approvalStatus !== WO_APPROVAL_STATUS.APPROVED) {
    throw new HttpError(409, 'Смета не принята клиентом');
  }
  if (!current.payment) {
    throw new HttpError(409, 'Сначала зафиксируйте оплату');
  }

  const actFile = actFileName(id);

  await prisma.$transaction(async (tx) => {
    const closed = await tx.workOrder.updateMany({
      where: { id, status: WO_STATUS.READY },
      data: {
        status: WO_STATUS.CLOSED,
        actFile,
        closedAt: new Date(),
      },
    });
    if (closed.count !== 1) {
      throw new HttpError(409, 'Закрыть можно наряд в статусе «готов»');
    }

    if (current.bayId) {
      const stillBusy = await tx.workOrder.count({
        where: {
          bayId: current.bayId,
          id: { not: id },
          status: { in: OPEN_STATUSES },
        },
      });
      if (stillBusy === 0) {
        await tx.serviceBay.update({
          where: { id: current.bayId },
          data: { status: BAY_STATUS.FREE },
        });
      }
    }

    const reserved = current.items.filter((item) => item.partId && item.isReserved);
    for (const item of reserved) {
      await tx.part.update({
        where: { id: item.partId },
        data: {
          stockQty: { decrement: item.quantity },
          reservedQty: { decrement: item.quantity },
        },
      });
    }
  });

  const closed = await reload(id);
  await writeActPdf(closed);
  return closed;
}

export async function getReceiptFile(id, actor) {
  const order = await getById(id, actor);
  if (!order.payment?.receiptFile) {
    throw new HttpError(409, 'Чек ещё не сформирован');
  }
  const fileName = order.payment.receiptFile;
  let content = await readStoredFile(fileName);
  if (!content) {
    await writeReceiptPdf(order);
    content = await readStoredFile(fileName);
  }
  if (!content) throw new HttpError(404, 'Чек не найден');
  return { fileName, content };
}

export async function getActFile(id, actor) {
  const order = await getById(id, actor);
  if (order.status !== WO_STATUS.CLOSED || !order.actFile) {
    throw new HttpError(409, 'Акт ещё не сформирован');
  }
  const fileName = order.actFile;
  let content = await readStoredFile(fileName);
  if (!content) {
    await writeActPdf(order);
    content = await readStoredFile(fileName);
  }
  if (!content) throw new HttpError(404, 'Акт не найден');
  return { fileName, content };
}
