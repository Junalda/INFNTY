import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../../middleware/auth.js';
import { paymentService } from './payment.service.js';
import { validate } from '../../utils/validation.js';

const checkoutSchema = z
  .object({
    type: z.enum(['subscription', 'topup', 'event']),
    amount: z.number().positive().optional(),
    hours: z.number().positive().optional(),
    referenceId: z.string().optional()
  })
  .superRefine((data, ctx) => {
    if (data.type === 'topup' && !data.hours) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['hours'], message: 'hours are required for top ups' });
    }
  });

export const paymentRouter = Router();

paymentRouter.post('/webhooks/payments', async (req, res, next) => {
  try {
    const signature = req.headers['x-infnty-signature'] as string | undefined;
    const rawBody = (req as any).rawBody as Buffer | undefined;
    const payload = await paymentService.handleWebhook(req.body, signature, rawBody);
    res.json({ received: true, payment: payload });
  } catch (error) {
    next(error);
  }
});

paymentRouter.use(authenticate);

paymentRouter.post('/payments/checkout', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(checkoutSchema, req.body);
    const result = await paymentService.createCheckout(req.user!.id, body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
