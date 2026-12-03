import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routers/authRouter.js';
import categoryRouter from './routers/admin/categoryRouter.js';
import serviceRouter from './routers/admin/serviceRouter.js';
import bayRouter from './routers/bayRouter.js';
import clientRouter from './routers/clientRouter.js';
import carRouter from './routers/carRouter.js';
import workOrderRouter from './routers/workOrderRouter.js';
import userRouter from './routers/dbadmin/userRouter.js';
import roleRouter from './routers/dbadmin/roleRouter.js';
import monitoringRouter from './routers/dbadmin/monitoringRouter.js';
import logRouter from './routers/dbadmin/logRouter.js';
import settingsRouter from './routers/dbadmin/settingsRouter.js';
import backupRouter from './routers/dbadmin/backupRouter.js';
import restoreRouter from './routers/dbadmin/restoreRouter.js';
import archiveRouter from './routers/dbadmin/archiveRouter.js';
import integrityRouter from './routers/dbadmin/integrityRouter.js';
import privacyRouter from './routers/dbadmin/privacyRouter.js';
import automationRouter from './routers/dbadmin/automationRouter.js';
import partRouter from './routers/storekeeper/partRouter.js';
import supplierRouter from './routers/storekeeper/supplierRouter.js';
import purchaseRouter from './routers/storekeeper/purchaseRouter.js';
import { startAutomation } from './services/automationService.js';
import { errorHandler } from './middleware/errorMiddleware.js';
import { logger } from './utils/logger.js';

const app = express();
const PORT = process.env.PORT || 3000;
const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
const hasFrontend = fs.existsSync(path.join(frontendDist, 'index.html'));

app.set('trust proxy', 1);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const selfOrigin = `${req.protocol}://${req.get('host')}`;
  const allowed = !origin || origin === process.env.CLIENT_URL || origin === selfOrigin;
  if (!allowed) return next();
  cors({ origin: origin || true, credentials: true })(req, res, next);
});
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/services', serviceRouter);
app.use('/api/bays', bayRouter);
app.use('/api/clients', clientRouter);
app.use('/api/cars', carRouter);
app.use('/api/work-orders', workOrderRouter);
app.use('/api/users', userRouter);
app.use('/api/roles', roleRouter);
app.use('/api/monitoring', monitoringRouter);
app.use('/api/logs', logRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/backups', backupRouter);
app.use('/api/restore', restoreRouter);
app.use('/api/archive', archiveRouter);
app.use('/api/integrity', integrityRouter);
app.use('/api/privacy', privacyRouter);
app.use('/api/automation', automationRouter);
app.use('/api/parts', partRouter);
app.use('/api/suppliers', supplierRouter);
app.use('/api/purchases', purchaseRouter);

if (hasFrontend) {
  app.use(express.static(frontendDist));
}

app.use((req, res, next) => {
  if ((req.method === 'GET' || req.method === 'HEAD') && hasFrontend && !req.path.startsWith('/api')) {
    return res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
      if (err) next(err);
    });
  }
  res.status(404).json({ message: 'Маршрут не найден' });
});

app.use(errorHandler);

app.listen(PORT, () => {
  startAutomation();
  logger.info(`Сервер запущен: http://localhost:${PORT}`);
});
