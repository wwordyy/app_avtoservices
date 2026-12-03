import { TOKEN_COOKIE, verifyToken } from '../utils/jwt.js';
import { ACCOUNT_TYPES } from '../utils/roles.js';
import { bannedMessage, findAccount } from '../services/authService.js';

export async function authMiddleware(req, res, next) {
  const token = req.cookies?.[TOKEN_COOKIE];
  if (!token) {
    return res.status(401).json({ message: 'Требуется авторизация' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Сессия истекла, войдите заново' : 'Недействительный токен';
    return res.status(401).json({ message });
  }

  const account = await findAccount(payload);
  if (!account) {
    return res.status(401).json({ message: 'Учётная запись не найдена' });
  }

  if (account.bannedAt) {
    res.clearCookie(TOKEN_COOKIE);
    return res.status(403).json({ message: bannedMessage(account.banReason) });
  }

  req.user = account;
  next();
}
