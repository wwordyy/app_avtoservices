import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';
import { WO_STATUS } from '../utils/workOrderStatus.js';
import { getSetting } from './settingsService.js';
import { toJson } from './dumpTables.js';
import { presentBackup } from './backupService.js';
import { deleteStoredFile, getFileOrDisk, readStoredFile, saveStoredFile } from './fileStore.js';

export const ARCHIVE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../archives');
const DEFAULT_ORDER_DAYS = 730;
const DEFAULT_AUDIT_DAYS = 365;

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function initiatorInclude() {
  return { initiator: { select: { fullName: true, login: true } } };
}

async function intSetting(key, fallback) {
  const value = Number(await getSetting(key, String(fallback)));
  return Number.isInteger(value) && value >= 1 && value <= 3650 ? value : fallback;
}

export async function getArchiveSettings() {
  const [orderDays, auditDays] = await Promise.all([
    intSetting('archive_order_days', DEFAULT_ORDER_DAYS),
    intSetting('archive_audit_days', DEFAULT_AUDIT_DAYS),
  ]);
  return { orderDays, auditDays };
}

export async function setArchiveSettings({ orderDays, auditDays }) {
  await prisma.$transaction([
    prisma.appSetting.upsert({
      where: { key: 'archive_order_days' },
      update: { value: String(orderDays) },
      create: { key: 'archive_order_days', value: String(orderDays) },
    }),
    prisma.appSetting.upsert({
      where: { key: 'archive_audit_days' },
      update: { value: String(auditDays) },
      create: { key: 'archive_audit_days', value: String(auditDays) },
    }),
  ]);
  return { orderDays, auditDays };
}

function csvCell(value) {
  if (value == null) return '';
  const text = String(value).replaceAll('"', '""');
  return /[;"\n]/.test(text) ? `"${text}"` : text;
}

function toCsv(rows) {
  if (!rows.length) return '';
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const lines = [keys.map(csvCell).join(';')];
  for (const row of rows) {
    lines.push(keys.map((key) => csvCell(row[key])).join(';'));
  }
  return lines.join('\n');
}

function flattenOrder(order) {
  return {
    id: order.id,
    status: order.status,
    totalAmount: order.totalAmount,
    closedAt: order.closedAt,
    carId: order.carId,
    mechanicId: order.mechanicId,
    bayId: order.bayId,
    actFile: order.actFile,
    paymentAmount: order.payment?.amount ?? '',
    paymentMethod: order.payment?.method ?? '',
    paymentPaidAt: order.payment?.paidAt ?? '',
    paymentReceipt: order.payment?.receiptFile ?? '',
  };
}

function flattenItem(item) {
  return {
    id: item.id,
    workOrderId: item.workOrderId,
    serviceId: item.serviceId,
    partId: item.partId,
    quantity: item.quantity,
    price: item.price,
  };
}

function flattenAudit(row) {
  return {
    id: String(row.id),
    action: row.action,
    entity: row.entity,
    entityId: row.entityId,
    createdAt: row.createdAt,
    userId: row.userId,
    clientId: row.clientId,
  };
}

function buildCsv({ orders, audit }) {
  const items = orders.flatMap((order) => order.items ?? []);
  const parts = [
    '# orders',
    toCsv(orders.map(flattenOrder)),
    '# items',
    toCsv(items.map(flattenItem)),
    '# audit',
    toCsv(audit.map(flattenAudit)),
  ];
  return parts.join('\n');
}

export async function previewArchive() {
  const settings = await getArchiveSettings();
  const orderBefore = daysAgo(settings.orderDays);
  const auditBefore = daysAgo(settings.auditDays);
  const [orders, audit] = await Promise.all([
    prisma.workOrder.findMany({
      where: { status: WO_STATUS.CLOSED, closedAt: { lt: orderBefore } },
      select: { id: true, payment: { select: { id: true } } },
    }),
    prisma.auditLog.count({ where: { createdAt: { lt: auditBefore } } }),
  ]);
  return {
    settings,
    orderBefore,
    auditBefore,
    orders: orders.length,
    payments: orders.filter((row) => row.payment).length,
    audit,
  };
}

export async function listArchives() {
  const rows = await prisma.backupLog.findMany({
    where: { kind: 'archive' },
    include: initiatorInclude(),
    orderBy: { startedAt: 'desc' },
    take: 100,
  });
  return rows.map(presentBackup);
}

export async function runArchive({ format = 'json', userId }) {
  if (!['json', 'csv'].includes(format)) {
    throw new HttpError(400, 'Формат: json или csv');
  }
  const info = await previewArchive();
  if (info.orders === 0 && info.audit === 0) {
    throw new HttpError(400, 'Нет записей старше срока хранения');
  }

  const [orders, audit] = await Promise.all([
    info.orders
      ? prisma.workOrder.findMany({
          where: { status: WO_STATUS.CLOSED, closedAt: { lt: info.orderBefore } },
          include: { items: true, payment: true, approvals: true },
        })
      : Promise.resolve([]),
    info.audit ? prisma.auditLog.findMany({ where: { createdAt: { lt: info.auditBefore } } }) : Promise.resolve([]),
  ]);

  const payload = {
    target: 'orders_and_audit',
    archivedAt: new Date().toISOString(),
    settings: info.settings,
    orders: toJson(orders),
    audit: toJson(audit),
  };
  const ext = format === 'csv' ? 'csv' : 'json';
  const fileName = `archive-${stamp()}.${ext}`;
  const content = format === 'csv' ? buildCsv({ orders: payload.orders, audit: payload.audit }) : JSON.stringify(payload);
  const comment = `наряды: ${orders.length}, аудит: ${audit.length}, ${format}`;

  const log = await prisma.backupLog.create({
    data: {
      kind: 'archive',
      status: 'running',
      fileName,
      initiatedBy: userId,
      comment: comment.slice(0, 255),
    },
  });

  try {
    await saveStoredFile(fileName, content);
    if (format === 'json') JSON.parse((await readStoredFile(fileName)).toString('utf8'));
    const sizeMb = Buffer.byteLength(content) / (1024 * 1024);

    const orderIds = orders.map((row) => row.id);
    const auditIds = audit.map((row) => row.id);
    await prisma.$transaction(async (tx) => {
      if (orderIds.length) {
        await tx.payment.deleteMany({ where: { workOrderId: { in: orderIds } } });
        await tx.workOrder.deleteMany({ where: { id: { in: orderIds } } });
      }
      if (auditIds.length) {
        await tx.auditLog.deleteMany({ where: { id: { in: auditIds } } });
      }
    });

    const saved = await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'success', sizeMb, finishedAt: new Date() },
      include: initiatorInclude(),
    });
    logger.info('Архивация выполнена', { fileName, orders: orders.length, audit: audit.length });
    return presentBackup(saved);
  } catch (err) {
    await deleteStoredFile(fileName).catch(() => {});
    await prisma.backupLog.update({
      where: { id: log.id },
      data: { status: 'error', finishedAt: new Date(), comment: String(err.message).slice(0, 255) },
    });
    logger.error('Ошибка архивации', { message: err.message });
    throw new HttpError(500, 'Не удалось выполнить архивацию');
  }
}

export async function getArchiveFile(id) {
  const row = await prisma.backupLog.findUnique({ where: { id } });
  if (!row?.fileName || row.kind !== 'archive' || row.status !== 'success') {
    throw new HttpError(404, 'Файл архива не найден');
  }
  if (row.fileName.includes('..') || row.fileName.includes('/') || row.fileName.includes('\\')) {
    throw new HttpError(400, 'Некорректное имя файла');
  }
  try {
    const stored = await getFileOrDisk(row.fileName, path.join(ARCHIVE_DIR, row.fileName));
    if (!stored) throw new Error('empty');
    const content = stored.toString('utf8');
    return { fileName: row.fileName, content };
  } catch {
    throw new HttpError(404, 'Файл архива не найден');
  }
}
