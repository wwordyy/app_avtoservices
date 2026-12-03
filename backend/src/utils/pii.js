import { createCipheriv, createDecipheriv, createHash, createHmac } from 'node:crypto';

export const CLIENT_PII = ['phone', 'email'];
export const USER_PII = ['fullName'];

function key() {
  const raw = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || 'avtopro-pii-key';
  return createHash('sha256').update(String(raw)).digest();
}

function ivFor(field) {
  return createHmac('sha256', key()).update(`pii:${field}`).digest().subarray(0, 16);
}

export function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith('enc$');
}

export function encryptPii(plain, field) {
  if (plain == null || plain === '') return plain;
  if (isEncrypted(plain)) return plain;
  const iv = ivFor(field);
  const cipher = createCipheriv('aes-256-cbc', key(), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return `enc$cbc$${iv.toString('base64url')}$${data.toString('base64url')}`;
}

export function decryptPii(value) {
  if (value == null || value === '' || !isEncrypted(value)) return value;
  const parts = String(value).split('$');
  if (parts[1] !== 'cbc' || parts.length !== 4) return value;
  try {
    const iv = Buffer.from(parts[2], 'base64url');
    const data = Buffer.from(parts[3], 'base64url');
    const decipher = createDecipheriv('aes-256-cbc', key(), iv);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return value;
  }
}

export function decryptFields(obj, fields) {
  return presentFields(obj, fields, { decrypt: true });
}

export function presentFields(obj, fields, { decrypt = false } = {}) {
  if (!obj) return obj;
  const out = { ...obj };
  for (const field of fields) {
    if (out[field] == null || out[field] === '') continue;
    const plain = decryptPii(out[field]);
    out[field] = decrypt ? plain : encryptPii(plain, field);
  }
  return out;
}
