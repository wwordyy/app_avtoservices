import { readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';
import { getSetting } from './settingsService.js';
import { DUMP_TABLES, toJson } from './dumpTables.js';
import { decryptPii } from '../utils/pii.js';
import { deleteStoredFile, getFileOrDisk, listStoredFileNames, readStoredFile, saveStoredFile } from './fileStore.js';

export const BACKUP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../backups');
const DEFAULT_KEEP_DAYS = 7;
const COPY_KINDS = ['full', 'incremental'];
const COPY_FILE = /^(full|incremental)-[\dTZ-]+\.json$/;
const CHILD_BY_ORDER = ['work_order_items', 'payments', 'work_order_approvals'];

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

export function presentBackup(row) {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    fileName: row.fileName,
    sizeMb: row.sizeMb != null ? Number(Number(row.sizeMb).toFixed(3)) : null,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    comment: row.comment,
    initiator: row.initiator
      ? { fullName: decryptPii(row.initiator.fullName), login: row.initiator.login }
      : null,
  };
}

function initiatorInclude() {
  return { initiator: { select: { fullName: true, login: true } } };
}

export async function getKeepDays() {
  const value = Number(await getSetting('backup_keep_days', String(DEFAULT_KEEP_DAYS)));
  return Number.isInteger(value) && value >= 1 && value <= 3650 ? value : DEFAULT_KEEP_DAYS;
}

export async function setKeepDays(keepDays) {
  await prisma.appSetting.upsert({
    where: { key: 'backup_keep_days' },
    update: { value: String(keepDays) },
    create: { key: 'backup_keep_days', value: String(keepDays) },
  });
  return keepDays;
}

export async function listBackups(kinds) {
  const rows = await prisma.backupLog.findMany({
    where: kinds?.length ? { kind: { in: kinds } } : undefined,
    include: initiatorInclude(),
    orderBy: { startedAt: 'desc' },
    take: 100,
  });
  return rows.map(presentBackup);
}

export async function getBackup(id) {
  const row = await prisma.backupLog.findUnique({
    where: { id },
    include: initiatorInclude(),
  });
  if (!row) {
    throw new HttpError(404, 'Копия не найдена');
  }
  return row;
}

async function collectTables(since) {
  const tables = {};
  for (const table of DUMP_TABLES) {
    if (table.key === 'backup_log') continue;
    if (since && CHILD_BY_ORDER.includes(table.key)) {
      tables[table.key] = [];
      continue;
    }
    const where = since && table.dateField ? { [table.dateField]: { gt: since } } : undefined;
    const rows = await prisma[table.model].findMany(where ? { where } : undefined);
    tables[table.key] = rows.map(toJson);
  }

  if (since) {
    const orderIds = (tables.work_orders ?? []).map((row) => row.id);
    if (orderIds.length) {
      tables.work_order_items = (await prisma.workOrderItem.findMany({
        where: { workOrderId: { in: orderIds } },
      })).map(toJson);

      const extraPayments = (await prisma.payment.findMany({
        where: { workOrderId: { in: orderIds } },
      })).map(toJson);
      const paymentIds = new Set((tables.payments ?? []).map((row) => row.id));
      tables.payments = [...(tables.payments ?? [])];
      for (const row of extraPayments) {
        if (!paymentIds.has(row.id)) tables.payments.push(row);
      }

      const extraApprovals = (await prisma.workOrderApproval.findMany({
        where: { workOrderId: { in: orderIds } },
      })).map(toJson);
      const approvalIds = new Set((tables.work_order_approvals ?? []).map((row) => row.id));
      tables.work_order_approvals = [...(tables.work_order_approvals ?? [])];
      for (const row of extraApprovals) {
        if (!approvalIds.has(row.id)) tables.work_order_approvals.push(row);
      }
    }
  }

  return tables;
}

function copyTime(row) {
  return new Date(row.finishedAt ?? row.startedAt ?? 0).getTime();
}

function backupFilePath(fileName) {
  const base = path.basename(String(fileName ?? ''));
  if (!COPY_FILE.test(base)) return null;
  return path.join(BACKUP_DIR, base);
}

async function removeCopyFile(fileName) {
  const filePath = backupFilePath(fileName);
  if (!filePath) return false;
  const base = path.basename(filePath);
  let removed = false;
  try {
    removed = await deleteStoredFile(base);
  } catch (err) {
    logger.error('Не удалось удалить файл копии', { fileName: base, message: err.message });
  }
  try {
    await unlink(filePath);
    removed = true;
  } catch (err) {
    if (err?.code !== 'ENOENT') logger.error('Не удалось удалить файл копии', { fileName: base, message: err.message });
  }
  return removed;
}

async function removeOrphanFiles(keptNames) {
  let removed = 0;
  const names = new Set(await listStoredFileNames().catch(() => []));
  for (const name of await readdir(BACKUP_DIR).catch(() => [])) names.add(name);
  for (const name of names) {
    if (!COPY_FILE.test(name) || keptNames.has(name)) continue;
    if (await removeCopyFile(name)) removed += 1;
  }
  return removed;
}

export async function purgeExpiredBackups(keepDays = null) {
  const days = keepDays ?? (await getKeepDays());
  const threshold = Date.now() - days * 24 * 60 * 60 * 1000;
  const copies = await prisma.backupLog.findMany({
    where: { kind: { in: COPY_KINDS } },
  });
  const latestFull = copies
    .filter((row) => row.kind === 'full' && row.status === 'success')
    .sort((a, b) => copyTime(b) - copyTime(a))[0];

  const expired = copies.filter((row) => {
    if (row.status === 'running') return false;
    if (latestFull && row.id === latestFull.id) return false;
    return copyTime(row) < threshold;
  });
  const removing = new Set(expired.map((row) => row.id));
  const keptNames = new Set(
    copies.filter((row) => !removing.has(row.id) && row.fileName).map((row) => row.fileName),
  );

  for (const row of expired) {
    if (row.fileName && !keptNames.has(row.fileName)) await removeCopyFile(row.fileName);
  }
  if (removing.size) {
    await prisma.backupLog.deleteMany({ where: { id: { in: [...removing] } } });
  }
  const orphans = await removeOrphanFiles(keptNames);
  const removed = removing.size + orphans;
  if (removed) logger.info('Удалены устаревшие резервные копии', { removed, keepDays: days });
  return removed;
}

export async function createBackup({ kind, comment, userId }) {
  if (!['full', 'incremental'].includes(kind)) {
    throw new HttpError(400, 'Тип копии: full или incremental');
  }

  let since = null;
  if (kind === 'incremental') {
    const lastFull = await prisma.backupLog.findFirst({
      where: { kind: 'full', status: 'success' },
      orderBy: { finishedAt: 'desc' },
    });
    if (!lastFull?.finishedAt) {
      throw new HttpError(400, 'Сначала сделайте полную копию');
    }
    since = lastFull.finishedAt;
  }

  const fileName = `${kind}-${stamp()}.json`;
  const log = await prisma.backupLog.create({
    data: {
      kind,
      status: 'running',
      fileName,
      initiatedBy: userId,
      comment: comment?.trim() ? comment.trim().slice(0, 255) : null,
    },
  });

  try {
    const payload = {
      kind,
      createdAt: new Date().toISOString(),
      since: since ? since.toISOString() : null,
      tables: await collectTables(since),
    };
    const text = JSON.stringify(payload);
    JSON.parse(text);
    await saveStoredFile(fileName, text);
    JSON.parse((await readStoredFile(fileName)).toString('utf8'));
    const sizeMb = Buffer.byteLength(text) / (1024 * 1024);
    const note = comment?.trim() ? `${comment.trim()} · файл прочитан` : 'файл прочитан после записи';
    const saved = await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'success', sizeMb, finishedAt: new Date(), comment: note.slice(0, 255) },
      include: initiatorInclude(),
    });
    await purgeExpiredBackups().catch((err) => {
      logger.error('Не удалось удалить старые копии', { message: err.message });
    });
    logger.info('Создана резервная копия', { kind, fileName });
    return presentBackup(saved);
  } catch (err) {
    await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'error', finishedAt: new Date(), comment: String(err.message).slice(0, 255) },
    });
    logger.error('Ошибка резервной копии', { kind, message: err.message });
    throw new HttpError(500, 'Не удалось создать копию');
  }
}

export async function getBackupFile(id) {
  const row = await prisma.backupLog.findUnique({ where: { id } });
  if (!row?.fileName || row.status !== 'success' || !['full', 'incremental'].includes(row.kind)) {
    throw new HttpError(404, 'Файл копии не найден');
  }
  let text;
  try {
    const stored = await getFileOrDisk(row.fileName, path.join(BACKUP_DIR, row.fileName));
    if (!stored) throw new Error('empty');
    text = stored.toString('utf8');
    JSON.parse(text);
  } catch {
    throw new HttpError(404, 'Файл копии не читается');
  }
  return { fileName: row.fileName, content: text };
}

export async function readDump(backup) {
  const file = await getBackupFile(backup.id);
  return JSON.parse(file.content);
}
