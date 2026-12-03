import { Router } from 'express';
import * as backupController from '../../controllers/dbadmin/backupController.js';
import { backupCreateRules, backupSettingsRules } from '../../validators/backupValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();
router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/', backupController.getAll);
router.put('/settings', backupSettingsRules, validate, backupController.updateSettings);
router.post('/', backupCreateRules, validate, backupController.create);
router.get('/:id/file', backupController.download);
export default router;
