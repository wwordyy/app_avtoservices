import bcrypt from 'bcrypt';
import { pbkdf2 as pbkdf2Cb, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { getSetting, PASSWORD_ALGOS } from '../services/settingsService.js';

const scrypt = promisify(scryptCb);
const pbkdf2 = promisify(pbkdf2Cb);

export const SALT_ROUNDS = 10;
export { PASSWORD_ALGOS };

export async function getPasswordAlgo() {
  const value = await getSetting('password_algo', 'bcrypt');
  return PASSWORD_ALGOS.includes(value) ? value : 'bcrypt';
}

export async function hashPassword(password) {
  const algo = await getPasswordAlgo();
  if (algo === 'scrypt') {
    const salt = randomBytes(16).toString('hex');
    const key = await scrypt(password, salt, 32);
    return `scrypt$${salt}$${Buffer.from(key).toString('hex')}`;
  }
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password, hash) {
  if (hash.startsWith('scrypt$')) {
    const [, salt, hex] = hash.split('$');
    const key = Buffer.from(await scrypt(password, salt, 32));
    const expected = Buffer.from(hex, 'hex');
    return key.length === expected.length && timingSafeEqual(key, expected);
  }
  if (hash.startsWith('pbkdf2$')) {
    const [, salt, hex] = hash.split('$');
    const key = await pbkdf2(password, salt, 120000, 32, 'sha256');
    const expected = Buffer.from(hex, 'hex');
    return key.length === expected.length && timingSafeEqual(key, expected);
  }
  return bcrypt.compare(password, hash);
}

export function generateTempPassword() {
  return randomBytes(5).toString('hex');
}
