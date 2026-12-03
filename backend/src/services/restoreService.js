import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';
import { SEQUENCES, TRUNCATE_SQL } from '../utils/dump.js';
import { getBackup, presentBackup, readDump } from './backupService.js';
import { DUMP_TABLES, prepareRow, restoreTables } from './dumpTables.js';

async function resetSequences() {
  for (const [table, column] of SEQUENCES) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${table}"', '${column}'), COALESCE((SELECT MAX("${column}") FROM "${table}"), 1), true)`,
    );
  }
}

async function upsertRows(table, rows) {
  let restored = 0;
  for (const row of rows) {
    const data = prepareRow(table, row);
    const idField = table.idField || 'id';
    const { [idField]: idValue, ...rest } = data;
    await prisma[table.model].upsert({
      where: { [idField]: idValue },
      create: data,
      update: rest,
    });
    restored += 1;
  }
  return restored;
}

function tableByKey(key) {
  return DUMP_TABLES.find((item) => item.key === key);
}

async function upsertFromDump(dump, key, id) {
  if (id == null) return;
  const table = tableByKey(key);
  const row = (dump.tables[key] ?? []).find((item) => Number(item.id) === Number(id));
  if (!row) return;
  await upsertRows(table, [row]);
}

export async function restoreFull({ backupId, reason, userId }) {
  if (!reason || String(reason).trim().length < 3) {
    throw new HttpError(400, 'Укажите причину восстановления');
  }
  const backup = await getBackup(backupId);
  if (!['full', 'incremental'].includes(backup.kind) || backup.status !== 'success') {
    throw new HttpError(400, 'Восстанавливать можно только успешную копию');
  }
  const dump = await readDump(backup);
  const log = await prisma.backupLog.create({
    data: {
      kind: 'restore',
      status: 'running',
      comment: reason.trim().slice(0, 255),
      initiatedBy: userId,
      fileName: backup.fileName,
    },
  });

  const replace = (dump.kind ?? backup.kind) === 'full';
  try {
    let restored = 0;
    if (replace) {
      await prisma.$executeRawUnsafe('SET session_replication_role = replica');
      try {
        await prisma.$executeRawUnsafe(TRUNCATE_SQL);
        for (const table of restoreTables()) {
          restored += await upsertRows(table, dump.tables[table.key] ?? []);
        }
        await resetSequences();
      } finally {
        await prisma.$executeRawUnsafe('SET session_replication_role = origin').catch(() => {});
      }
      const saved = await prisma.backupLog.create({
        data: {
          kind: 'restore',
          status: 'success',
          comment: `${reason.trim()} · записей: ${restored}`.slice(0, 255),
          initiatedBy: userId,
          fileName: backup.fileName,
          finishedAt: new Date(),
        },
        include: { initiator: { select: { fullName: true, login: true } } },
      });
      logger.info('База восстановлена из полной копии', { backupId, restored });
      return presentBackup(saved);
    }

    for (const table of restoreTables()) {
      restored += await upsertRows(table, dump.tables[table.key] ?? []);
    }
    const saved = await prisma.backupLog.update({
      where: { id: log.id },
      data: {
        status: 'success',
        finishedAt: new Date(),
        comment: `${reason.trim()} · записей: ${restored}`.slice(0, 255),
      },
      include: { initiator: { select: { fullName: true, login: true } } },
    });
    logger.info('База дополнена из копии', { backupId, restored });
    return presentBackup(saved);
  } catch (err) {
    await prisma.$executeRawUnsafe('SET session_replication_role = origin').catch(() => {});
    await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'error', finishedAt: new Date(), comment: String(err.message).slice(0, 255) },
    }).catch(() => {});
    logger.error('Ошибка восстановления', { backupId, message: err.message });
    throw new HttpError(500, 'Не удалось восстановить базу');
  }
}

export async function restoreObject({ backupId, reason, entity, entityId, userId }) {
  if (!reason || String(reason).trim().length < 3) {
    throw new HttpError(400, 'Укажите причину восстановления');
  }
  const map = {
    work_order: {
      key: 'work_orders',
      extras: ['work_order_items', 'payments', 'work_order_approvals'],
      parent: 'workOrderId',
    },
    client: { key: 'clients', extras: [] },
    user: { key: 'users', extras: ['mechanics'], extraId: 'userId' },
  };
  const spec = map[entity];
  if (!spec) throw new HttpError(400, 'Можно восстановить заказ-наряд, клиента или сотрудника');
  const id = Number(entityId);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Укажите идентификатор объекта');

  const backup = await getBackup(backupId);
  if (!['full', 'incremental'].includes(backup.kind) || backup.status !== 'success') {
    throw new HttpError(400, 'Восстанавливать можно только успешную копию');
  }
  const dump = await readDump(backup);
  const table = tableByKey(spec.key);
  const row = (dump.tables[spec.key] ?? []).find((item) => Number(item.id) === id);
  if (!row) throw new HttpError(404, 'Объект в этой копии не найден');

  const log = await prisma.backupLog.create({
    data: {
      kind: 'restore',
      status: 'running',
      comment: reason.trim().slice(0, 255),
      initiatedBy: userId,
      fileName: backup.fileName,
    },
  });

  try {
    if (entity === 'work_order') {
      const car = (dump.tables.cars ?? []).find((item) => Number(item.id) === Number(row.carId));
      if (car) {
        await upsertFromDump(dump, 'clients', car.clientId);
        await upsertFromDump(dump, 'cars', car.id);
      }
      if (row.mechanicId) {
        const mechanic = (dump.tables.mechanics ?? []).find((item) => Number(item.id) === Number(row.mechanicId));
        if (mechanic) {
          await upsertFromDump(dump, 'users', mechanic.userId);
          await upsertFromDump(dump, 'mechanics', mechanic.id);
        }
      }
      await upsertFromDump(dump, 'service_bays', row.bayId);
    }

    await upsertRows(table, [row]);

    if (entity === 'work_order') {
      const items = (dump.tables.work_order_items ?? []).filter((item) => Number(item.workOrderId) === id);
      for (const item of items) {
        await upsertFromDump(dump, 'services', item.serviceId);
        await upsertFromDump(dump, 'parts', item.partId);
      }
    }

    for (const extraKey of spec.extras) {
      const extraTable = tableByKey(extraKey);
      const fk = spec.parent || spec.extraId || 'id';
      const extraRows = (dump.tables[extraKey] ?? []).filter((item) => Number(item[fk]) === id);
      if (extraRows.length) await upsertRows(extraTable, extraRows);
    }

    const saved = await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'success', finishedAt: new Date() },
      include: { initiator: { select: { fullName: true, login: true } } },
    });
    logger.info('Восстановлен объект', { entity, entityId: id, backupId });
    return presentBackup(saved);
  } catch (err) {
    await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'error', finishedAt: new Date(), comment: String(err.message).slice(0, 255) },
    });
    logger.error('Ошибка восстановления объекта', { message: err.message });
    throw new HttpError(500, 'Не удалось восстановить объект');
  }
}
