import { Router } from 'express';
import * as clientController from '../controllers/clientController.js';
import { clientBodyRules, clientCreateRules } from '../validators/clientValidators.js';
import { validate } from '../middleware/validateMiddleware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireClient, requireRole } from '../middleware/roleMiddleware.js';
import { ROLES } from '../utils/roles.js';

const router = Router();

router.use(authMiddleware);

router.get('/', requireRole(ROLES.ADMIN, ROLES.MASTER), clientController.getAll);
router.post('/', requireRole(ROLES.MASTER), clientCreateRules, validate, clientController.create);
router.put('/me', requireClient, clientBodyRules, validate, clientController.updateMe);
router.post('/:id/reset-password', requireRole(ROLES.MASTER), clientController.resetPassword);
router.get('/:id', requireRole(ROLES.ADMIN, ROLES.MASTER), clientController.getById);
router.put('/:id', requireRole(ROLES.MASTER), clientBodyRules, validate, clientController.update);

export default router;
