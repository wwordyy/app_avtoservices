import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maskValue } from './mask.js';

export const APP_LOG_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../logs/app.log');

function formatExtra(extra) {
  if (extra == null) return '';
  return ` ${JSON.stringify(maskValue(extra))}`;
}

let dbWrites = 0;

function persist(level, message, extra) {
  const at = new Date().toISOString();
  const masked = extra == null ? null : maskValue(extra);
  const line = `${JSON.stringify({ at, level, message, extra: masked })}\n`;
  mkdir(path.dirname(APP_LOG_FILE), { recursive: true })
    .then(() => appendFile(APP_LOG_FILE, line))
    .catch(() => {});

  import('../prisma.js')
    .then(async ({ prisma }) => {
      await prisma.appLog.create({
        data: {
          at: new Date(at),
          level,
          message: String(message).slice(0, 500),
          extra: masked ?? undefined,
        },
      });
      dbWrites += 1;
      if (dbWrites % 50 === 0) {
        const threshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        await prisma.appLog.deleteMany({ where: { at: { lt: threshold } } });
      }
    })
    .catch(() => {});
}

function write(level, stream, message, extra) {
  const time = new Date().toISOString().replace('T', ' ').slice(0, 19);
  stream(`${time} ${level.padEnd(5)} ${message}${formatExtra(extra)}`);
  persist(level, message, extra);
}

export const logger = {
  info: (message, extra) => write('INFO', console.log, message, extra),
  warn: (message, extra) => write('WARN', console.warn, message, extra),
  error: (message, extra) => write('ERROR', console.error, message, extra),
};
