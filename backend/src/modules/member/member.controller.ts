import { Router } from 'express';
import { authenticate, AuthRequest } from '../../middleware/auth.js';
import { memberService } from './member.service.js';

export const memberRouter = Router();

memberRouter.use(authenticate);

memberRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const payload = await memberService.getProfile(req.user!.id);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

memberRouter.get('/bookings', async (req: AuthRequest, res, next) => {
  try {
    const data = await memberService.getBookings(req.user!.id);
    res.json({ items: data });
  } catch (error) {
    next(error);
  }
});

memberRouter.get('/balance', async (req: AuthRequest, res, next) => {
  try {
    const payload = await memberService.getProfile(req.user!.id);
    res.json({ balance: payload.balance });
  } catch (error) {
    next(error);
  }
});

memberRouter.get('/credits', async (req: AuthRequest, res, next) => {
  try {
    const ledger = await memberService.getCreditLedger(req.user!.id);
    res.json({ items: ledger });
  } catch (error) {
    next(error);
  }
});

memberRouter.get('/invoices', async (req: AuthRequest, res, next) => {
  try {
    const invoices = await memberService.getInvoices(req.user!.id);
    res.json({ items: invoices });
  } catch (error) {
    next(error);
  }
});

memberRouter.get('/events', async (req: AuthRequest, res, next) => {
  try {
    const events = await memberService.listEvents(req.user!.id);
    res.json({ items: events });
  } catch (error) {
    next(error);
  }
});

memberRouter.get('/affiliate', async (req: AuthRequest, res, next) => {
  try {
    const summary = await memberService.getAffiliateSummary(req.user!.id);
    res.json(summary ?? { affiliate: null });
  } catch (error) {
    next(error);
  }
});
