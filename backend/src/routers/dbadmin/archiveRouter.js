import { Router } from 'express';
import * as archiveController from '../../controllers/dbadmin/archiveController.js';
import { archiveRunRules, archiveSettingsRules } from '../../validators/backupValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();
router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/', archiveController.getAll);
router.put('/settings', archiveSettingsRules, validate, archiveController.updateSettings);
router.post('/', archiveRunRules, validate, archiveController.run);
router.get('/:id/file', archiveController.download);
export default router;
