import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../Middleware/validation.middleware';
import { authenticate } from '../../Middleware/auth.middleware';
import {
  registerSchema,
  confirmEmailSchema,
  resendConfirmEmailSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
} from './auth.validation';

const router = Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/confirm-email', validate(confirmEmailSchema), authController.confirmEmail);
router.post('/resend-confirm-email', validate(resendConfirmEmailSchema), authController.resendConfirmEmail);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh-token', validate(refreshTokenSchema), authController.refreshToken);
router.post('/logout', authenticate, authController.logout);
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.post('/google', validate(googleAuthSchema), authController.googleAuth);
router.post('/activate', validate(loginSchema), authController.activateAccount);

export default router;
