import { Router } from 'express';
import * as bayController from '../controllers/admin/bayController.js';
import { bayRules } from '../validators/bayValidators.js';
import { validate } from '../middleware/validateMiddleware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { ROLES } from '../utils/roles.js';

const router = Router();

router.use(authMiddleware);

router.get('/', requireRole(ROLES.ADMIN, ROLES.MASTER), bayController.getAll);
router.get('/:id', requireRole(ROLES.ADMIN, ROLES.MASTER), bayController.getById);
router.post('/', requireRole(ROLES.ADMIN), bayRules, validate, bayController.create);
router.put('/:id', requireRole(ROLES.ADMIN), bayRules, validate, bayController.update);
router.delete('/:id', requireRole(ROLES.ADMIN), bayController.remove);

export default router;
