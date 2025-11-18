import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest, requireRole } from '../../middleware/auth.js';
import { subscriptionService } from './subscription.service.js';
import { validate } from '../../utils/validation.js';

const startSchema = z.object({ planId: z.string().optional(), planSlug: z.string().optional() }).refine((data) => data.planId || data.planSlug, {
  message: 'planId or planSlug is required'
});

const changeSchema = startSchema;

const adminSchema = z.object({
  status: z.string().optional(),
  periodEnd: z.string().optional(),
  autoTopUp: z.boolean().optional(),
  planId: z.string().optional()
});

const cancelSchema = z.object({ reason: z.string().optional() });

export const subscriptionRouter = Router();

subscriptionRouter.use(authenticate);

subscriptionRouter.get('/me', async (req: AuthRequest, res, next) => {
  try {
    const payload = await subscriptionService.getSubscriptionSummary(req.user!.id);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

subscriptionRouter.post('/start', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(startSchema, req.body);
    const subscription = await subscriptionService.startSubscription(req.user!.id, body);
    res.status(201).json(subscription);
  } catch (error) {
    next(error);
  }
});

subscriptionRouter.post('/change-plan', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(changeSchema, req.body);
    const subscription = await subscriptionService.changePlan(req.user!.id, body);
    res.json(subscription);
  } catch (error) {
    next(error);
  }
});

subscriptionRouter.post('/cancel', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(cancelSchema, req.body ?? {});
    const subscription = await subscriptionService.cancelSubscription(req.user!.id, body.reason);
    res.json(subscription);
  } catch (error) {
    next(error);
  }
});

subscriptionRouter.post('/resume', async (req: AuthRequest, res, next) => {
  try {
    const subscription = await subscriptionService.resumeSubscription(req.user!.id);
    res.json(subscription);
  } catch (error) {
    next(error);
  }
});

subscriptionRouter.patch('/admin/:id', requireRole(['ADMIN', 'SUPER_ADMIN']), async (req, res, next) => {
  try {
    const body = validate(adminSchema, req.body);
    const subscription = await subscriptionService.adminAdjust(req.params.id, body);
    res.json(subscription);
  } catch (error) {
    next(error);
  }
});
