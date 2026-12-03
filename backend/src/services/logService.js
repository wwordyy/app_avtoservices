import { readFile } from 'node:fs/promises';
import { prisma } from '../prisma.js';
import { APP_LOG_FILE } from '../utils/logger.js';
import { decryptPii } from '../utils/pii.js';

const LEVELS = ['INFO', 'WARN', 'ERROR', 'AUDIT'];
const LIST_LIMIT = 300;

export function parseLogFilters(query = {}) {
  const level = LEVELS.includes(query.level) ? query.level : null;
  return {
    level,
    from: parseBound(query.from, false),
    to: parseBound(query.to, true),
  };
}

function parseBound(value, endOfDay) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function inRange(iso, from, to) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return false;
  if (from && time < from.getTime()) return false;
  if (to && time > to.getTime()) return false;
  return true;
}

function detailsText(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function appRow(item, id) {
  return {
    id,
    at: item.at,
    level: item.level,
    message: item.message,
    actor: '',
    action: '',
    entity: '',
    entityId: null,
    ip: '',
    details: detailsText(item.extra),
  };
}

async function readAppLogs(filters) {
  if (filters.level === 'AUDIT') return [];

  const where = {
    level: { in: filters.level ? [filters.level] : ['INFO', 'WARN', 'ERROR'] },
  };
  if (filters.from || filters.to) {
    where.at = {};
    if (filters.from) where.at.gte = filters.from;
    if (filters.to) where.at.lte = filters.to;
  }

  const dbRows = await prisma.appLog.findMany({
    where,
    orderBy: { at: 'desc' },
    take: 5000,
  }).catch(() => []);

  const rows = dbRows.map((item) => appRow(
    { at: item.at.toISOString(), level: item.level, message: item.message, extra: item.extra },
    `app-${item.id.toString()}`,
  ));
  const seen = new Set(rows.map((row) => `${row.at}|${row.level}|${row.message}`));

  let text = '';
  try {
    text = await readFile(APP_LOG_FILE, 'utf8');
  } catch {
    return rows;
  }

  const lines = text.trim() ? text.trim().split('\n') : [];
  const start = Math.max(0, lines.length - 5000);
  for (const [index, line] of lines.slice(start).entries()) {
    try {
      const item = JSON.parse(line);
      if (!LEVELS.slice(0, 3).includes(item.level)) continue;
      if (filters.level && item.level !== filters.level) continue;
      if (!inRange(item.at, filters.from, filters.to)) continue;
      const key = `${item.at}|${item.level}|${item.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(appRow(item, `app-${item.at}-${index}`));
    } catch {
      // битая строка файла — пропускаем
    }
  }

  return rows;
}

async function readAuditLogs(filters) {
  if (filters.level && filters.level !== 'AUDIT') return [];

  const where = {};
  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = filters.from;
    if (filters.to) where.createdAt.lte = filters.to;
  }

  const items = await prisma.auditLog.findMany({
    where,
    include: {
      user: { select: { fullName: true, login: true } },
      client: { select: { fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: LIST_LIMIT,
  });

  return items.map((item) => ({
    id: `audit-${item.id.toString()}`,
    at: item.createdAt.toISOString(),
    level: 'AUDIT',
    message: `${item.action} ${item.entity}${item.entityId != null ? ` #${item.entityId}` : ''}`,
    actor: item.user
      ? `${decryptPii(item.user.fullName)} (${item.user.login})`
      : decryptPii(item.client?.fullName) || '',
    action: item.action,
    entity: item.entity,
    entityId: item.entityId,
    ip: item.ip || '',
    details: detailsText(
      item.oldValue != null || item.newValue != null ? { old: item.oldValue, new: item.newValue } : null,
    ),
  }));
}

export async function listLogs(filters) {
  const [appRows, auditRows] = await Promise.all([readAppLogs(filters), readAuditLogs(filters)]);
  return [...appRows, ...auditRows]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, LIST_LIMIT);
}

function csvCell(value) {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  if (/[";\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(rows) {
  const header = ['Время', 'Уровень', 'Сообщение', 'Исполнитель', 'Действие', 'Объект', 'IP', 'Детали'];
  const lines = [
    header.join(';'),
    ...rows.map((row) =>
      [row.at, row.level, row.message, row.actor, row.action, row.entity, row.ip, row.details].map(csvCell).join(';'),
    ),
  ];
  return `\uFEFF${lines.join('\n')}`;
}

export function csvFileName() {
  const day = new Date().toISOString().slice(0, 10);
  return `logs-${day}.csv`;
}
