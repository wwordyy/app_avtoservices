import { ACCOUNT_TYPES } from '../utils/roles.js';
import { logger } from '../utils/logger.js';

function deny(req, res, message) {
  logger.warn('Попытка запрещённого действия', {
    path: req.originalUrl,
    method: req.method,
    role: req.user?.role ?? req.user?.type ?? null,
  });
  return res.status(403).json({ message });
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (req.user?.type !== ACCOUNT_TYPES.STAFF || !roles.includes(req.user.role)) {
      return deny(req, res, 'Недостаточно прав');
    }
    next();
  };
}

export function requireClient(req, res, next) {
  if (req.user?.type !== ACCOUNT_TYPES.CLIENT) {
    return deny(req, res, 'Доступно только клиентам');
  }
  next();
}

export function requireStaffOrClient(...roles) {
  return (req, res, next) => {
    if (req.user?.type === ACCOUNT_TYPES.CLIENT) return next();
    if (req.user?.type === ACCOUNT_TYPES.STAFF && roles.includes(req.user.role)) return next();
    return deny(req, res, 'Недостаточно прав');
  };
}
