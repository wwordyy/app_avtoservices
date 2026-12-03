import { Router } from 'express';
import * as monitoringController from '../../controllers/dbadmin/monitoringController.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/', monitoringController.getSnapshot);

export default router;
