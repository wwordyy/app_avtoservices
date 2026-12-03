import { Router } from 'express';
import * as supplierController from '../../controllers/storekeeper/supplierController.js';
import { supplierRules } from '../../validators/supplierValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.STOREKEEPER));

router.get('/', supplierController.getAll);
router.post('/', supplierRules, validate, supplierController.create);
router.put('/:id', supplierRules, validate, supplierController.update);
router.delete('/:id', supplierController.remove);

export default router;
