import 'dotenv/config';
import jwt from 'jsonwebtoken';

const { JWT_SECRET, JWT_EXPIRES_IN = '24h' } = process.env;

if (!JWT_SECRET) {
  throw new Error('Не задан JWT_SECRET');
}

export const TOKEN_COOKIE = 'token';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function getTokenExpiry(token) {
  return new Date(jwt.decode(token).exp * 1000);
}
