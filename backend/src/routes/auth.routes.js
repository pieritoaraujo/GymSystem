import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, refreshSchema } from '../schemas/auth.schema.js';
import { login, register, me, forgotPassword, resetPassword, refresh } from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', validate(loginSchema), login);

router.post('/refresh', validate(refreshSchema), refresh);

router.post('/register', validate(registerSchema), register);

router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);

router.post('/reset-password', requireAuth, validate(resetPasswordSchema), resetPassword);

router.get('/me', requireAuth, me);

export default router;