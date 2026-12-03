import { Router } from 'express';
import * as privacyController from '../../controllers/dbadmin/privacyController.js';
import { banUserRules } from '../../validators/userValidators.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();
router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/clients', privacyController.search);
router.post('/clients/:id/decrypt', privacyController.decrypt);
router.post('/clients/:id/reset-password', privacyController.resetPassword);
router.post('/clients/:id/ban', banUserRules, validate, privacyController.ban);
router.post('/clients/:id/unban', privacyController.unban);
router.post('/clients/:id/forget', privacyController.forget);
export default router;
