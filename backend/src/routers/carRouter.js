import { Router } from 'express';
import * as carController from '../controllers/carController.js';
import { carCreateRules, carUpdateRules } from '../validators/carValidators.js';
import { validate } from '../middleware/validateMiddleware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole, requireStaffOrClient } from '../middleware/roleMiddleware.js';
import { photoUpload } from '../middleware/uploadMiddleware.js';
import { ROLES } from '../utils/roles.js';

const router = Router();

router.use(authMiddleware);

router.get('/', requireStaffOrClient(ROLES.ADMIN, ROLES.MASTER), carController.getAll);
router.get('/:id', requireStaffOrClient(ROLES.ADMIN, ROLES.MASTER), carController.getById);
router.post('/', requireStaffOrClient(ROLES.MASTER), carCreateRules, validate, carController.create);
router.post('/:id/photo', requireStaffOrClient(ROLES.MASTER), photoUpload, carController.setPhoto);
router.put('/:id', requireRole(ROLES.MASTER), carUpdateRules, validate, carController.update);

export default router;
