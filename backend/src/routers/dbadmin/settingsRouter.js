import { Router } from 'express';
import * as settingsController from '../../controllers/dbadmin/settingsController.js';
import { settingsBodyRules } from '../../validators/settingsValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));

router.get('/', settingsController.getAll);
router.put('/', settingsBodyRules, validate, settingsController.update);

export default router;
