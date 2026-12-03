import { Router } from 'express';
import * as partController from '../../controllers/storekeeper/partController.js';
import { partRules } from '../../validators/partValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware);

router.get('/', requireRole(ROLES.STOREKEEPER, ROLES.MECHANIC), partController.getAll);

router.use(requireRole(ROLES.STOREKEEPER));

router.get('/shortage', partController.getShortage);
router.get('/:id', partController.getById);
router.post('/', partRules, validate, partController.create);
router.put('/:id', partRules, validate, partController.update);
router.delete('/:id', partController.remove);

export default router;
