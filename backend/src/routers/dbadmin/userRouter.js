import { Router } from 'express';
import * as userController from '../../controllers/dbadmin/userController.js';
import { banUserRules, userBodyRules, userCreateRules } from '../../validators/userValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));

router.get('/', userController.getAll);
router.post('/', userCreateRules, validate, userController.create);
router.post('/:id/decrypt', userController.decrypt);
router.post('/:id/reset-password', userController.resetPassword);
router.post('/:id/ban', banUserRules, validate, userController.ban);
router.post('/:id/unban', userController.unban);
router.put('/:id', userBodyRules, validate, userController.update);
router.delete('/:id', userController.remove);

export default router;
