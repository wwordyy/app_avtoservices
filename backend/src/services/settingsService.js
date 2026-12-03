import { prisma } from '../prisma.js';
import { HttpError } from '../utils/HttpError.js';

export const PASSWORD_ALGOS = ['bcrypt', 'scrypt'];

export async function getSetting(key, fallback = null) {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function getSettings() {
  const passwordAlgo = await getSetting('password_algo', 'bcrypt');
  return {
    passwordAlgo: PASSWORD_ALGOS.includes(passwordAlgo) ? passwordAlgo : 'bcrypt',
  };
}

export async function setSetting(key, value) {
  const text = String(value).slice(0, 100);
  await prisma.appSetting.upsert({
    where: { key },
    update: { value: text },
    create: { key, value: text },
  });
}

export async function updateSettings({ passwordAlgo }) {
  if (passwordAlgo != null) {
    if (!PASSWORD_ALGOS.includes(passwordAlgo)) {
      throw new HttpError(400, 'Выберите bcrypt или scrypt');
    }
    await setSetting('password_algo', passwordAlgo);
  }
  return getSettings();
}
