import { prisma } from '../prisma.js';
import { logger } from '../utils/logger.js';
import { maskValue } from '../utils/mask.js';
import { ACCOUNT_TYPES } from '../utils/roles.js';

function requestIp(req) {
  const raw = req?.ip || req?.socket?.remoteAddress || '';
  const ip = raw.replace(/^::ffff:/, '');
  return ip || null;
}

function requestUserAgent(req) {
  const value = req?.get?.('user-agent') || req?.headers?.['user-agent'] || '';
  return value.slice(0, 255) || null;
}

function actorFrom({ req, userId, clientId }) {
  if (userId) return { userId };
  if (clientId) return { clientId };
  if (req?.user?.type === ACCOUNT_TYPES.STAFF) return { userId: req.user.id };
  if (req?.user?.type === ACCOUNT_TYPES.CLIENT) return { clientId: req.user.id };
  return null;
}

export async function writeAudit({
  req,
  action,
  entity,
  entityId,
  oldValue,
  newValue,
  userId,
  clientId,
}) {
  const actor = actorFrom({ req, userId, clientId });
  if (!actor) {
    logger.warn('AUDIT пропущен: нет исполнителя', { action, entity, entityId });
    return;
  }

  try {
    await prisma.auditLog.create({
      data: {
        ...actor,
        action,
        entity,
        entityId: entityId ?? null,
        oldValue: oldValue == null ? undefined : maskValue(oldValue),
        newValue: newValue == null ? undefined : maskValue(newValue),
        ip: requestIp(req),
        userAgent: requestUserAgent(req),
      },
    });
  } catch (err) {
    logger.error('Не удалось записать audit_log', { action, entity, entityId, err });
  }
}
