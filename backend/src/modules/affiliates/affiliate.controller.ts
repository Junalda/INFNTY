import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest, requireRole } from '../../middleware/auth.js';
import { affiliateService } from './affiliate.service.js';
import { validate } from '../../utils/validation.js';

const linkSchema = z.object({ code: z.string() });
const createSchema = z.object({ code: z.string(), ownerId: z.string().optional(), commissionRate: z.number().min(0).max(1).optional() });

export const affiliateRouter = Router();

affiliateRouter.post('/affiliates/link', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const body = validate(linkSchema, req.body);
    const referral = await affiliateService.linkUserToAffiliate(req.user!.id, body.code);
    res.status(201).json({ referral });
  } catch (error) {
    next(error);
  }
});

affiliateRouter.get('/affiliates/mine', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const summary = await affiliateService.getAffiliateDashboard(req.user!.id);
    res.json(summary);
  } catch (error) {
    next(error);
  }
});

affiliateRouter.post('/affiliates', authenticate, requireRole(['ADMIN', 'SUPER_ADMIN']), async (req, res, next) => {
  try {
    const body = validate(createSchema, req.body);
    const affiliate = await affiliateService.createAffiliate(body);
    res.status(201).json({ affiliate });
  } catch (error) {
    next(error);
  }
});

affiliateRouter.get('/affiliates', authenticate, requireRole(['ADMIN', 'SUPER_ADMIN']), async (_req, res, next) => {
  try {
    const affiliates = await affiliateService.listAffiliates();
    res.json({ items: affiliates });
  } catch (error) {
    next(error);
  }
});
