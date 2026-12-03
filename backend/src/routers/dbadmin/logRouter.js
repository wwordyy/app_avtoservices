import { Router } from 'express';
import * as logController from '../../controllers/dbadmin/logController.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/export', logController.exportCsv);
router.get('/', logController.getAll);

export default router;
