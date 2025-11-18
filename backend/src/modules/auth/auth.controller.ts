import { Router } from 'express';
import { z } from 'zod';
import { authService } from './auth.service.js';
import { validate } from '../../utils/validation.js';

const registerSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6) });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(6) });

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const payload = await authService.register(validate(registerSchema, req.body));
    res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = validate(loginSchema, req.body);
    const payload = await authService.login(body.email, body.password);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

authRouter.post('/magic-link', (_req, res) => {
  res.json({ message: 'Magic link email queued', expiresInMinutes: 10 });
});

authRouter.post('/password/reset', (_req, res) => {
  res.json({ message: 'Password reset instructions sent' });
});
