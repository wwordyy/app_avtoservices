import { prisma } from '../prisma.js';
import { logger } from '../utils/logger.js';
import { ROLES } from '../utils/roles.js';
import { decryptPii } from '../utils/pii.js';
import { getSetting, setSetting } from './settingsService.js';
import { createBackup, purgeExpiredBackups } from './backupService.js';
import { previewArchive } from './archiveService.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const COPY_KINDS = ['full', 'incremental'];
const AUTO_MARK = 'автоматически: неделя';
const DISMISSED_KEY = 'automation_dismissed';
const LOAD_KEY = 'automation_load';
const LOGIN_DISMISSED_KEY = 'automation_login_dismissed';
const LOGIN_BURST_LIMIT = 3;
const LOGIN_BURST_WINDOW_MS = 2 * 60 * 1000;
const LOGIN_BURST_MINUTES = Math.round(LOGIN_BURST_WINDOW_MS / 60000);

function timesLabel(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} раз`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} раза`;
  return `${count} раз`;
}

const dismissedLoginIds = new Set();

let backupLock = false;
let timer = null;

function toNumber(value) {
  if (value == null) return 0;
  if (typeof value === 'bigint') return Number(value);
  return Number(value) || 0;
}

function parseJson(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function readJson(key, fallback) {
  return parseJson(await getSetting(key, ''), fallback);
}

async function findDbAdminId() {
  const user = await prisma.user.findFirst({
    where: { role: { name: ROLES.DB_ADMIN } },
    select: { id: true },
  });
  return user?.id ?? null;
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export async function ensureWeeklyBackup(userId) {
  if (backupLock) return null;

  const lastSuccess = await prisma.backupLog.findFirst({
    where: { kind: { in: COPY_KINDS }, status: 'success' },
    orderBy: { finishedAt: 'desc' },
  });
  const age = lastSuccess?.finishedAt ? Date.now() - new Date(lastSuccess.finishedAt).getTime() : Infinity;
  const lastFull = await prisma.backupLog.findFirst({
    where: { kind: 'full', status: 'success' },
    orderBy: { finishedAt: 'desc' },
  });
  const copiedToday = lastSuccess?.finishedAt && new Date(lastSuccess.finishedAt) >= startOfToday();
  const kind = age >= WEEK_MS || !lastSuccess ? 'full' : copiedToday || !lastFull ? null : 'incremental';
  if (!kind) return null;

  const running = await prisma.backupLog.findFirst({
    where: { kind: { in: COPY_KINDS }, status: 'running' },
    select: { id: true },
  });
  if (running) return null;

  backupLock = true;
  try {
    const actorId = userId ?? (await findDbAdminId());
    const backup = await createBackup({
      kind,
      comment: kind === 'full' ? AUTO_MARK : 'автоматически: день',
      userId: actorId,
    });
    logger.info('Автоматическая резервная копия', { id: backup.id, kind });
    return backup;
  } catch (err) {
    logger.error('Не удалось сделать автоматическую копию', { message: err.message });
    return null;
  } finally {
    backupLock = false;
  }
}

function isAutoWeekly(row) {
  return Boolean(row?.comment?.includes(AUTO_MARK));
}

function formatWhen(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('ru-RU');
}

async function collectLoad() {
  const [[database], [activity], workOrders, preview] = await Promise.all([
    prisma.$queryRaw`SELECT pg_database_size(current_database())::bigint AS size_bytes`,
    prisma.$queryRaw`
      SELECT
        count(*)::int AS connections,
        count(*) FILTER (WHERE state = 'active' AND pid <> pg_backend_pid())::int AS active_queries
      FROM pg_stat_activity
      WHERE datname = current_database()
    `,
    prisma.workOrder.count(),
    previewArchive(),
  ]);
  return {
    sizeBytes: toNumber(database.size_bytes),
    connections: activity.connections,
    activeQueries: activity.active_queries,
    workOrders,
    archiveOrders: preview.orders,
    archiveAudit: preview.audit,
  };
}

function archiveNeeded(load) {
  return load.archiveOrders > 0 || load.archiveAudit > 0;
}

function archiveText(load) {
  const parts = [];
  if (load.archiveOrders) parts.push(`закрытых нарядов: ${load.archiveOrders}`);
  if (load.archiveAudit) parts.push(`записей аудита: ${load.archiveAudit}`);
  return `Накопились данные старше срока хранения (${parts.join(', ')}). Рекомендуется выполнить архивацию.`;
}

function burstKey(row) {
  if (row.userId) return `user:${row.userId}`;
  if (row.clientId) return `client:${row.clientId}`;
  return null;
}

async function loginBurstAlerts(dismissedLoginId) {
  const since = new Date(Date.now() - LOGIN_BURST_WINDOW_MS);
  const rows = await prisma.auditLog.findMany({
    where: { action: 'login', createdAt: { gte: since } },
    select: { id: true, userId: true, clientId: true },
    orderBy: { id: 'asc' },
  });

  const groups = new Map();
  for (const row of rows) {
    const key = burstKey(row);
    if (!key) continue;
    const group = groups.get(key) ?? { key, count: 0, lastId: 0 };
    group.count += 1;
    group.lastId = row.id;
    groups.set(key, group);
  }

  const bursts = [...groups.values()].filter((group) => group.count >= LOGIN_BURST_LIMIT);
  if (!bursts.length) return [];

  const userIds = bursts.filter((group) => group.key.startsWith('user:')).map((group) => Number(group.key.slice(5)));
  const clientIds = bursts.filter((group) => group.key.startsWith('client:')).map((group) => Number(group.key.slice(7)));
  const [users, clients] = await Promise.all([
    userIds.length
      ? prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, fullName: true, login: true, role: { select: { name: true } } },
        })
      : [],
    clientIds.length
      ? prisma.client.findMany({
          where: { id: { in: clientIds } },
          select: { id: true, fullName: true },
        })
      : [],
  ]);
  const userMap = new Map(users.map((user) => [user.id, user]));
  const clientMap = new Map(clients.map((client) => [client.id, client]));

  const alerts = [];
  for (const group of bursts) {
    const [kind, rawId] = group.key.split(':');
    const entityId = Number(rawId);
    const id = `login:${kind}:${entityId}:${group.lastId}`;
    if (dismissedLoginIds.has(id) || dismissedLoginId === id) continue;

    if (kind === 'user') {
      const user = userMap.get(entityId);
      if (!user || user.role?.name === ROLES.DB_ADMIN) continue;
      const name = decryptPii(user.fullName) || user.login;
      alerts.push({
        id,
        type: 'login',
        tone: 'warning',
        title: 'Частые входы в систему',
        text: `Сотрудник «${user.login}» (${name}, ${user.role?.name}) вошёл ${timesLabel(group.count)} за ${LOGIN_BURST_MINUTES} мин. Это может быть основанием для блокировки.`,
        to: '/dbadmin/users',
        toLabel: 'К пользователям',
      });
      continue;
    }

    const client = clientMap.get(entityId);
    if (!client) continue;
    const name = decryptPii(client.fullName) || `клиент #${entityId}`;
    alerts.push({
      id,
      type: 'login',
      tone: 'warning',
      title: 'Частые входы в систему',
      text: `Клиент «${name}» вошёл ${timesLabel(group.count)} за ${LOGIN_BURST_MINUTES} мин. Это может быть основанием для блокировки.`,
      to: '/dbadmin/users',
      toLabel: 'К пользователям',
    });
  }
  return alerts;
}

export async function getAlerts({ userId } = {}) {
  await ensureWeeklyBackup(userId);

  const [lastSuccess, lastCopy, load, dismissed, loginDismissed] = await Promise.all([
    prisma.backupLog.findFirst({
      where: { kind: { in: COPY_KINDS }, status: 'success' },
      orderBy: { finishedAt: 'desc' },
    }),
    prisma.backupLog.findFirst({
      where: { kind: { in: COPY_KINDS } },
      orderBy: { startedAt: 'desc' },
    }),
    collectLoad(),
    readJson(DISMISSED_KEY, {}),
    getSetting(LOGIN_DISMISSED_KEY, ''),
  ]);

  const prev = await readJson(LOAD_KEY, null);
  if (!prev || Date.now() - Number(prev.at || 0) > 24 * 60 * 60 * 1000) {
    await setSetting(
      LOAD_KEY,
      JSON.stringify({ at: Date.now(), wo: load.workOrders, sz: load.sizeBytes, cn: load.connections }),
    );
  }

  const alerts = [];

  if (lastSuccess && isAutoWeekly(lastSuccess)) {
    const id = `backup:${lastSuccess.id}`;
    if (dismissed.backup !== id) {
      alerts.push({
        id,
        type: 'backup',
        tone: 'success',
        title: 'Резервная копия создана автоматически',
        text: `Прошла неделя с предыдущего бэкапа, полная копия сделана ${formatWhen(lastSuccess.finishedAt)}.`,
        to: '/dbadmin/backups',
        toLabel: 'К копиям',
      });
    }
  }

  if (lastCopy?.status === 'error') {
    const id = `error:${lastCopy.id}`;
    if (dismissed.error !== id) {
      alerts.push({
        id,
        type: 'backup-error',
        tone: 'error',
        title: 'Ошибка резервного копирования',
        text: lastCopy.comment || 'Последняя копия завершилась с ошибкой. Запустите бэкап вручную.',
        to: '/dbadmin/backups',
        toLabel: 'К копиям',
      });
    }
  }

  if (archiveNeeded(load)) {
    const id = `archive:${load.archiveOrders}:${load.archiveAudit}`;
    if (dismissed.archive !== id) {
      alerts.push({
        id,
        type: 'archive',
        tone: 'warning',
        title: 'Нужна архивация',
        text: archiveText(load),
        to: '/dbadmin/archive',
        toLabel: 'К архивации',
      });
    }
  }

  alerts.push(...(await loginBurstAlerts(loginDismissed)));

  return alerts;
}

export async function dismissAlert(id) {
  const raw = String(id);
  if (raw.startsWith('login:')) {
    dismissedLoginIds.add(raw);
    await setSetting(LOGIN_DISMISSED_KEY, raw.slice(0, 100));
    return;
  }
  const dismissed = await readJson(DISMISSED_KEY, {});
  const [type] = raw.split(':');
  const key = type === 'error' ? 'error' : type === 'archive' ? 'archive' : 'backup';
  dismissed[key] = raw.slice(0, 80);
  await setSetting(DISMISSED_KEY, JSON.stringify(dismissed));
}

export function startAutomation() {
  if (timer) return;
  const tick = () => {
    purgeExpiredBackups()
      .catch((err) => logger.error('Не удалось удалить старые копии', { message: err.message }))
      .finally(() => {
        ensureWeeklyBackup().catch((err) => {
          logger.error('Автоматизация', { message: err.message });
        });
      });
  };
  setTimeout(tick, 5000);
  timer = setInterval(tick, HOUR_MS);
  if (typeof timer.unref === 'function') timer.unref();
}
