import { Router } from 'express';
import * as serviceController from '../../controllers/admin/serviceController.js';
import { serviceRules } from '../../validators/serviceValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware);

router.get('/', requireRole(ROLES.ADMIN, ROLES.MASTER, ROLES.MECHANIC), serviceController.getAll);
router.get('/:id', requireRole(ROLES.ADMIN, ROLES.MASTER, ROLES.MECHANIC), serviceController.getById);
router.post('/', requireRole(ROLES.ADMIN), serviceRules, validate, serviceController.create);
router.put('/:id', requireRole(ROLES.ADMIN), serviceRules, validate, serviceController.update);
router.delete('/:id', requireRole(ROLES.ADMIN), serviceController.remove);

export default router;
