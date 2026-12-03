import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import {
  registerRules,
  clientLoginRules,
  staffLoginRules,
  changePasswordRules,
  forgotPasswordRules,
  themeRules,
} from '../validators/authValidators.js';
import { validate } from '../middleware/validateMiddleware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', registerRules, validate, authController.register);
router.post('/login', clientLoginRules, validate, authController.loginClient);
router.post('/forgot-password', forgotPasswordRules, validate, authController.forgotPassword);
router.post('/staff/login', staffLoginRules, validate, authController.loginStaff);
router.post('/logout', authController.logout);
router.get('/me', authMiddleware, authController.me);
router.put('/password', authMiddleware, changePasswordRules, validate, authController.changePassword);
router.put('/theme', authMiddleware, themeRules, validate, authController.updateTheme);

export default router;
