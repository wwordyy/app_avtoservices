import { Router } from 'express';
import * as purchaseController from '../../controllers/storekeeper/purchaseController.js';
import { purchaseRules } from '../../validators/purchaseValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.STOREKEEPER));

router.get('/', purchaseController.getAll);
router.post('/', purchaseRules, validate, purchaseController.create);
router.post('/:id/receive', purchaseController.receive);
router.post('/:id/cancel', purchaseController.cancel);

export default router;
