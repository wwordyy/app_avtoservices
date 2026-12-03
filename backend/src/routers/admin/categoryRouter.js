import { Router } from 'express';
import * as categoryController from '../../controllers/admin/categoryController.js';
import { categoryRules } from '../../validators/categoryValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.ADMIN));

router.get('/', categoryController.getAll);
router.get('/:id', categoryController.getById);
router.post('/', categoryRules, validate, categoryController.create);
router.put('/:id', categoryRules, validate, categoryController.update);
router.delete('/:id', categoryController.remove);

export default router;
