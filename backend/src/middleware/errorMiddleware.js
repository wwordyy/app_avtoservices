import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  if (err.code === 'P2025') {
    return res.status(404).json({ message: 'Запись не найдена' });
  }
  if (err.code === 'P2002') {
    return res.status(409).json({ message: 'Такая запись уже существует' });
  }
  if (err.code === 'P2003') {
    return res.status(409).json({ message: 'Нельзя удалить: есть связанные записи' });
  }
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }

  logger.error('Ошибка сервера', { message: err.message, stack: err.stack });
  res.status(500).json({ message: 'Ошибка сервера' });
}
