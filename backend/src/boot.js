import 'dotenv/config';

if (process.env.SEED_ON_START === 'true') {
  await import('../prisma/seed.js');
}

await import('./server.js');
