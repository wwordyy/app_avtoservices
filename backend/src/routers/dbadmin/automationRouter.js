import { Router } from 'express';
import { body } from 'express-validator';
import * as automationController from '../../controllers/dbadmin/automationController.js';
import { validate } from '../../middleware/validateMiddleware.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { requireRole } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../utils/roles.js';

const router = Router();
router.use(authMiddleware, requireRole(ROLES.DB_ADMIN));
router.get('/', automationController.getAlerts);
router.post(
  '/dismiss',
  body('id').isString().trim().notEmpty().withMessage('Укажите уведомление'),
  validate,
  automationController.dismiss,
);

export default router;
