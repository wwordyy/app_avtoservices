import { statfs } from 'node:fs/promises';
import { prisma } from '../prisma.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const COPY_KINDS = ['full', 'incremental'];

let previousIo = null;

function toNumber(value) {
  if (value == null) return null;
  if (typeof value === 'bigint') return Number(value);
  return Number(value);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let ioUsesByteColumns = null;

async function readIo() {
  try {
    if (ioUsesByteColumns == null) {
      const [probe] = await prisma.$queryRaw`
        SELECT EXISTS (
          SELECT 1
          FROM pg_attribute
          WHERE attrelid = 'pg_stat_io'::regclass
            AND attname = 'read_bytes'
            AND NOT attisdropped
        ) AS has_bytes
      `;
      ioUsesByteColumns = Boolean(probe.has_bytes);
    }

    const [row] = ioUsesByteColumns
      ? await prisma.$queryRaw`
          SELECT
            coalesce(sum(read_bytes), 0)::bigint AS read_bytes,
            coalesce(sum(write_bytes), 0)::bigint AS write_bytes
          FROM pg_stat_io
        `
      : await prisma.$queryRaw`
          SELECT
            coalesce(sum(reads * op_bytes), 0)::bigint AS read_bytes,
            coalesce(sum(writes * op_bytes), 0)::bigint AS write_bytes
          FROM pg_stat_io
        `;
    return {
      at: Date.now(),
      readBytes: toNumber(row.read_bytes) ?? 0,
      writeBytes: toNumber(row.write_bytes) ?? 0,
    };
  } catch {
    ioUsesByteColumns = null;
    return { at: Date.now(), readBytes: 0, writeBytes: 0 };
  }
}

function ratesFrom(current, previous) {
  const seconds = (current.at - previous.at) / 1000;
  if (seconds < 0.4) return { readBytesPerSec: null, writeBytesPerSec: null };
  return {
    readBytesPerSec: Math.max(0, (current.readBytes - previous.readBytes) / seconds),
    writeBytesPerSec: Math.max(0, (current.writeBytes - previous.writeBytes) / seconds),
  };
}

async function getIoRates() {
  const current = await readIo();
  if (!previousIo) {
    await sleep(700);
    const next = await readIo();
    const rates = ratesFrom(next, current);
    previousIo = next;
    return rates;
  }
  const rates = ratesFrom(current, previousIo);
  previousIo = current;
  return rates;
}

const MB = 1024 * 1024;

function diskFreeRatio(disk) {
  if (disk?.totalBytes == null || disk.totalBytes <= 0 || disk.freeBytes == null) return null;
  return disk.freeBytes / disk.totalBytes;
}

export function buildAdvice(snapshot) {
  const advice = [];
  const ratio = diskFreeRatio(snapshot.disk);
  const connections = snapshot.activity?.connections ?? 0;
  const maxConnections = snapshot.activity?.maxConnections ?? 0;
  const queries = snapshot.activity?.activeQueries ?? 0;
  const write = snapshot.io?.writeBytesPerSec;
  const read = snapshot.io?.readBytesPerSec;
  const last = snapshot.backup?.last;
  const warning = snapshot.backup?.warning;

  if (ratio != null && ratio < 0.2) {
    const percent = Math.round(ratio * 100);
    advice.push({
      id: 'disk',
      tone: ratio < 0.1 ? 'error' : 'warning',
      metric: 'disk',
      title: 'Мало места на диске',
      text: `Свободно ${percent}%. Сократите срок хранения копий или архивируйте старые наряды, чтобы разгрузить диск.`,
      to: '/dbadmin/archive',
      toLabel: 'К архивации',
    });
  }

  if (warning) {
    const failed = last?.status === 'error';
    advice.push({
      id: 'backup',
      tone: failed ? 'error' : 'warning',
      metric: 'backup',
      title: failed ? 'Последняя копия с ошибкой' : 'Резервная копия устарела',
      text: failed
        ? `${warning}. Запустите полную копию вручную и проверьте журнал.`
        : `${warning}. Система сама делает полную копию раз в неделю и инкрементальную каждый день — можно не ждать и запустить сейчас.`,
      to: '/dbadmin/backups',
      toLabel: 'К копиям',
    });
  }

  if (maxConnections > 0 && connections / maxConnections >= 0.6) {
    advice.push({
      id: 'connections',
      tone: connections / maxConnections >= 0.8 ? 'error' : 'warning',
      metric: 'connections',
      title: 'Много подключений к СУБД',
      text: `Занято ${connections} из ${maxConnections} слотов. Закройте лишние сессии (pgAdmin, зависшие клиенты) или увеличьте max_connections.`,
      to: '/dbadmin/logs',
      toLabel: 'К журналам',
    });
  }

  if (queries >= 5) {
    advice.push({
      id: 'queries',
      tone: queries >= 10 ? 'error' : 'warning',
      metric: 'queries',
      title: 'Высокая нагрузка запросов',
      text: `Сейчас выполняется запросов: ${queries}. Проверьте журналы. Если копится история нарядов — архивация снизит нагрузку на рабочую базу.`,
      to: '/dbadmin/logs',
      toLabel: 'К журналам',
    });
  }

  if (write != null && write > 2 * MB) {
    advice.push({
      id: 'write',
      tone: 'warning',
      metric: 'write',
      title: 'Высокая скорость записи',
      text: 'База активно пишется на диск. Имеет смысл убедиться, что свежая копия есть, и не откладывать архивацию закрытых нарядов.',
      to: '/dbadmin/backups',
      toLabel: 'К копиям',
    });
  }

  if (read != null && read > 5 * MB) {
    advice.push({
      id: 'read',
      tone: 'warning',
      metric: 'read',
      title: 'Высокая скорость чтения',
      text: 'Большой поток чтения с диска. Проверьте целостность и журналы — возможны тяжёлые выборки по всей истории.',
      to: '/dbadmin/integrity',
      toLabel: 'К целостности',
    });
  }

  if (snapshot.database?.sizeBytes > 80 * MB) {
    advice.push({
      id: 'size',
      tone: 'warning',
      metric: 'size',
      title: 'База разрослась',
      text: 'Рабочая база занимает больше 80 МБ. Если есть закрытые наряды и аудит старше срока, архивация уменьшит размер.',
      to: '/dbadmin/archive',
      toLabel: 'К архивации',
    });
  }

  if (!advice.length) {
    advice.push({
      id: 'ok',
      tone: 'success',
      metric: null,
      title: 'Показатели в норме',
      text: 'Критических отклонений нет. Полная копия — раз в неделю, инкрементальная — каждый день. Архивацию запускайте, когда появятся записи старше срока хранения.',
    });
  }

  return advice;
}

async function getDisk(dataDirectory) {
  try {
    const stats = await statfs(dataDirectory);
    const block = toNumber(stats.bsize) || 0;
    return {
      path: dataDirectory,
      freeBytes: (toNumber(stats.bavail) || 0) * block,
      totalBytes: (toNumber(stats.blocks) || 0) * block,
    };
  } catch {
    return { path: dataDirectory, freeBytes: null, totalBytes: null };
  }
}

function backupWarning(lastSuccess) {
  if (!lastSuccess?.finishedAt) return 'Нет успешной резервной копии';
  if (Date.now() - new Date(lastSuccess.finishedAt).getTime() > DAY_MS) {
    return 'Последняя успешная копия старше суток';
  }
  return null;
}

function serializeBackup(row) {
  if (!row) return null;
  return {
    kind: row.kind,
    status: row.status,
    fileName: row.fileName,
    sizeMb: row.sizeMb != null ? Number(row.sizeMb) : null,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
  };
}

const ORDER_STATUSES = [
  'записан',
  'принят',
  'диагностика',
  'согласование',
  'в работе',
  'готов',
  'закрыт',
  'отменён',
];

function startOfDay(offsetDays) {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + offsetDays);
  return day;
}

function countBy(rows, field) {
  const map = new Map();
  for (const row of rows) {
    const key = row[field];
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

export const USER_ACTIVE_DAYS = 7;

export async function recentLoginIds(accountField) {
  const since = new Date(Date.now() - USER_ACTIVE_DAYS * 24 * 60 * 60 * 1000);
  const rows = await prisma.auditLog.findMany({
    where: { action: 'login', [accountField]: { not: null }, createdAt: { gte: since } },
    select: { [accountField]: true },
    distinct: [accountField],
  });
  return new Set(rows.map((row) => row[accountField]));
}

export function isAccountActive(account, recentIds) {
  return !account.bannedAt && recentIds.has(account.id);
}

function activityStats(accounts, recentIds) {
  const recent = recentIds instanceof Set ? recentIds : new Set(recentIds);
  let active = 0;
  let inactive = 0;
  let banned = 0;
  for (const row of accounts) {
    if (row.bannedAt) banned += 1;
    if (isAccountActive(row, recent)) active += 1;
    else inactive += 1;
  }
  return { active, inactive, banned, total: accounts.length };
}

async function getSystemStats() {
  const from = startOfDay(-6);
  const [orders, payments, parts, bays, backups, clients, cars, staffRows, clientRows, staffLogins, clientLogins] =
    await Promise.all([
    prisma.workOrder.findMany({ select: { status: true } }),
    prisma.payment.findMany({
      where: { paidAt: { gte: from } },
      select: { amount: true, paidAt: true },
    }),
    prisma.part.findMany({ select: { stockQty: true, reservedQty: true, minStock: true } }),
    prisma.serviceBay.findMany({ select: { status: true } }),
    prisma.backupLog.findMany({
      where: { kind: { in: COPY_KINDS } },
      select: { status: true },
    }),
    prisma.client.count(),
    prisma.car.count(),
    prisma.user.findMany({ select: { id: true, bannedAt: true } }),
    prisma.client.findMany({ select: { id: true, bannedAt: true } }),
    recentLoginIds('userId'),
    recentLoginIds('clientId'),
  ]);

  const orderCounts = countBy(orders, 'status');
  const known = new Set(ORDER_STATUSES);
  const ordersByStatus = [
    ...ORDER_STATUSES.map((status) => ({ status, count: orderCounts.get(status) ?? 0 })),
    ...[...orderCounts.entries()]
      .filter(([status]) => !known.has(status))
      .map(([status, count]) => ({ status, count })),
  ];

  const paymentsWeek = Array.from({ length: 7 }, (_, index) => {
    const day = startOfDay(index - 6);
    const next = startOfDay(index - 5);
    const amount = payments
      .filter((row) => row.paidAt >= day && row.paidAt < next)
      .reduce((sum, row) => sum + Number(row.amount), 0);
    return {
      label: day.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }),
      amount: Math.round(amount * 100) / 100,
    };
  });

  const low = parts.filter((part) => part.stockQty - part.reservedQty < part.minStock).length;
  const bayCounts = countBy(bays, 'status');
  const backupCounts = countBy(backups, 'status');

  return {
    ordersByStatus,
    paymentsWeek,
    paymentsTotal: paymentsWeek.reduce((sum, day) => sum + day.amount, 0),
    warehouse: {
      total: parts.length,
      low,
      ok: Math.max(0, parts.length - low),
    },
    bays: {
      busy: bayCounts.get('занят') ?? 0,
      free: bayCounts.get('свободен') ?? 0,
    },
    backups: {
      success: backupCounts.get('success') ?? 0,
      error: backupCounts.get('error') ?? 0,
    },
    counts: {
      clients,
      cars,
      orders: orders.length,
    },
    users: {
      days: USER_ACTIVE_DAYS,
      staff: activityStats(staffRows, staffLogins),
      clients: activityStats(clientRows, clientLogins),
    },
  };
}

async function getTableSizes() {
  const rows = await prisma.$queryRaw`
    SELECT
      c.relname AS name,
      pg_total_relation_size(c.oid)::bigint AS size_bytes
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY pg_total_relation_size(c.oid) DESC
    LIMIT 8
  `;
  return rows.map((row) => ({
    name: row.name,
    sizeBytes: toNumber(row.size_bytes) ?? 0,
  }));
}

export async function getSnapshot() {
  const [[database], [activity], lastCopy, lastSuccess, io, tables, system] = await Promise.all([
    prisma.$queryRaw`
      SELECT
        current_database() AS name,
        current_setting('data_directory') AS data_directory,
        pg_database_size(current_database())::bigint AS size_bytes
    `,
    prisma.$queryRaw`
      SELECT
        count(*)::int AS connections,
        count(*) FILTER (WHERE state = 'active' AND pid <> pg_backend_pid())::int AS active_queries,
        current_setting('max_connections')::int AS max_connections
      FROM pg_stat_activity
      WHERE datname = current_database()
    `,
    prisma.backupLog.findFirst({
      where: { kind: { in: COPY_KINDS } },
      orderBy: { startedAt: 'desc' },
    }),
    prisma.backupLog.findFirst({
      where: { kind: { in: COPY_KINDS }, status: 'success' },
      orderBy: { finishedAt: 'desc' },
    }),
    getIoRates(),
    getTableSizes(),
    getSystemStats(),
  ]);

  const warning = backupWarning(lastSuccess);
  const snapshot = {
    collectedAt: new Date().toISOString(),
    database: {
      name: database.name,
      sizeBytes: toNumber(database.size_bytes),
    },
    disk: await getDisk(database.data_directory),
    activity: {
      connections: activity.connections,
      activeQueries: activity.active_queries,
      maxConnections: activity.max_connections,
    },
    io,
    tables,
    system,
    backup: {
      last: serializeBackup(lastCopy),
      lastSuccess: serializeBackup(lastSuccess),
      warning,
    },
  };
  snapshot.advice = buildAdvice(snapshot);
  return snapshot;
}
