import { Router } from 'express';
import * as integrityController from '../../controllers/dbadmin/integrityController.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();
router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/', integrityController.run);
export default router;
