import { Router } from 'express';
import * as roleController from '../../controllers/dbadmin/roleController.js';
import { roleBodyRules } from '../../validators/roleValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));

router.get('/', roleController.getAll);
router.post('/', roleBodyRules, validate, roleController.create);
router.delete('/:id', roleController.remove);

export default router;
