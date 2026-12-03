import multer from 'multer';
import { HttpError } from '../utils/HttpError.js';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED.has(file.mimetype)) {
      cb(new HttpError(400, 'Допустимы JPEG, PNG или WebP'));
      return;
    }
    cb(null, true);
  },
});

export function photoUpload(req, res, next) {
  upload.single('photo')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new HttpError(400, 'Файл не больше 5 МБ'));
    }
    return next(err.status ? err : new HttpError(400, err.message || 'Не удалось загрузить файл'));
  });
}
