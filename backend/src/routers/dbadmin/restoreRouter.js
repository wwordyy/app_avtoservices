import { Router } from 'express';
import * as restoreController from '../../controllers/dbadmin/restoreController.js';
import { restoreRules } from '../../validators/backupValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();
router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/', restoreController.options);
router.post('/', restoreRules, validate, restoreController.run);
export default router;
