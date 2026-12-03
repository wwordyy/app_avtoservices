import { v2 as cloudinary } from 'cloudinary';
import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';

function client() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const api_key = process.env.CLOUDINARY_API_KEY?.trim();
  const api_secret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloud_name || !api_key || !api_secret) {
    throw new HttpError(500, 'Загрузка фото не настроена');
  }
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  return cloudinary;
}

export async function uploadCarImage(buffer, carId, mimetype = 'image/jpeg') {
  const api = client();
  try {
    const result = await api.uploader.upload(`data:${mimetype};base64,${buffer.toString('base64')}`, {
      folder: 'avtopro/cars',
      public_id: `car-${carId}`,
      overwrite: true,
      invalidate: true,
      resource_type: 'image',
    });
    if (!result?.secure_url) {
      throw new HttpError(400, 'Не удалось загрузить фото');
    }
    return result.secure_url;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    logger.error('Cloudinary upload failed', { message: err.message, http_code: err.http_code });
    throw new HttpError(400, 'Не удалось загрузить фото');
  }
}
