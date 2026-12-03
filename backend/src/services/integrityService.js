import { prisma } from '../prisma.js';
import { WO_STATUS } from '../utils/workOrderStatus.js';

function issue(rule, entity, entityId, detail) {
  return { rule, entity, entityId, detail, message: `${rule}: ${detail}` };
}

export async function runIntegrity() {
  const issues = [];

  const reservedParts = await prisma.$queryRaw`
    SELECT p.id_part AS id,
           p.reserved_qty AS reserved,
           COALESCE((
             SELECT SUM(i.quantity)
             FROM work_order_items i
             JOIN work_orders w ON w.id_work_order = i.work_order_id
             WHERE i.part_id = p.id_part
               AND i.is_reserved = true
               AND w.status NOT IN ('закрыт', 'отменён')
           ), 0) AS actual
    FROM parts p
    WHERE p.reserved_qty <> COALESCE((
      SELECT SUM(i.quantity)
      FROM work_order_items i
      JOIN work_orders w ON w.id_work_order = i.work_order_id
      WHERE i.part_id = p.id_part
        AND i.is_reserved = true
        AND w.status NOT IN ('закрыт', 'отменён')
    ), 0)
  `;
  for (const row of reservedParts) {
    issues.push(
      issue(
        'Резерв запчастей',
        'запчасть',
        Number(row.id),
        `резерв ${row.reserved}, по открытым нарядам ${row.actual}`,
      ),
    );
  }

  const unpaid = await prisma.workOrder.findMany({
    where: { status: WO_STATUS.CLOSED, payment: { is: null } },
    select: { id: true },
  });
  for (const row of unpaid) {
    issues.push(issue('Оплата закрытого наряда', 'заказ-наряд', row.id, 'нет оплаты'));
  }

  const noCloseMeta = await prisma.workOrder.findMany({
    where: { status: WO_STATUS.CLOSED, OR: [{ actFile: null }, { closedAt: null }] },
    select: { id: true, actFile: true, closedAt: true },
  });
  for (const row of noCloseMeta) {
    issues.push(
      issue(
        'Закрытие наряда',
        'заказ-наряд',
        row.id,
        !row.closedAt && !row.actFile ? 'нет даты закрытия и акта' : !row.closedAt ? 'нет даты закрытия' : 'нет акта',
      ),
    );
  }

  const amountMismatch = await prisma.$queryRaw`
    SELECT w.id_work_order AS id, w.total_amount AS total, p.amount AS paid
    FROM work_orders w
    JOIN payments p ON p.work_order_id = w.id_work_order
    WHERE w.status = 'закрыт' AND w.total_amount <> p.amount
  `;
  for (const row of amountMismatch) {
    issues.push(
      issue('Сумма оплаты', 'заказ-наряд', Number(row.id), `сумма ${row.total} не равна оплате ${row.paid}`),
    );
  }

  const busyEmpty = await prisma.$queryRaw`
    SELECT b.id_bay AS id, b.status
    FROM service_bays b
    WHERE (b.status = 'занят' AND NOT EXISTS (
            SELECT 1 FROM work_orders w
            WHERE w.bay_id = b.id_bay AND w.status NOT IN ('закрыт', 'отменён')
          ))
       OR (b.status = 'свободен' AND EXISTS (
            SELECT 1 FROM work_orders w
            WHERE w.bay_id = b.id_bay AND w.status NOT IN ('закрыт', 'отменён')
          ))
  `;
  for (const row of busyEmpty) {
    issues.push(issue('Статус поста', 'пост', Number(row.id), `статус «${row.status}» не совпадает с открытыми нарядами`));
  }

  const noMechanic = await prisma.workOrder.findMany({
    where: { status: { in: [WO_STATUS.IN_PROGRESS, WO_STATUS.READY] }, mechanicId: null },
    select: { id: true, status: true },
  });
  for (const row of noMechanic) {
    issues.push(issue('Назначение механика', 'заказ-наряд', row.id, `статус «${row.status}», механик не назначен`));
  }

  const mechanicUsers = await prisma.user.findMany({
    where: { role: { OR: [{ name: 'механик' }, { access: 'механик' }] }, mechanic: { is: null } },
    select: { id: true },
  });
  for (const row of mechanicUsers) {
    issues.push(issue('Карточка механика', 'сотрудник', row.id, 'роль механика, нет карточки'));
  }

  const xorItems = await prisma.$queryRaw`
    SELECT id_item AS id, work_order_id AS "workOrderId"
    FROM work_order_items
    WHERE (service_id IS NULL AND part_id IS NULL)
       OR (service_id IS NOT NULL AND part_id IS NOT NULL)
  `;
  for (const row of xorItems) {
    issues.push(
      issue('Позиция наряда', 'позиция', Number(row.id), `наряд #${row.workOrderId}: нужна либо услуга, либо запчасть`),
    );
  }

  return {
    checkedAt: new Date().toISOString(),
    ok: issues.length === 0,
    count: issues.length,
    issues,
  };
}
