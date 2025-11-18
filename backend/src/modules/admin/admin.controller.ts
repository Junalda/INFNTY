import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole, AuthRequest } from '../../middleware/auth.js';
import { adminService } from './admin.service.js';
import { bookingService } from '../bookings/bookings.service.js';
import { validate } from '../../utils/validation.js';
import { eventsService } from '../events/events.service.js';
import { subscriptionService } from '../subscriptions/subscription.service.js';
import { runRenewalOnce } from '../../jobs/subscriptionRenewal.job.js';
import { affiliateService } from '../affiliates/affiliate.service.js';
import { paymentService } from '../payments/payment.service.js';

const hoursSchema = z.object({ hours: z.number(), reason: z.string().default('Manual adjustment') });
const roomSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  location: z.string(),
  capacity: z.number().min(1),
  dayPassLimit: z.number().min(0).nullable().optional(),
  equipment: z.record(z.any()).optional()
});
const planSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  slug: z.string(),
  monthlyPrice: z.number(),
  hoursPerMonth: z.number().nullable()
});
const blockSchema = z.object({ start: z.string(), end: z.string(), reason: z.string() });
const openingHoursSchema = z.array(
  z.object({ dayOfWeek: z.number().min(0).max(6), openMinutes: z.number().min(0).max(1440), closeMinutes: z.number().min(0).max(1440) })
);
const userPatchSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  status: z.string().optional(),
  role: z.string().optional()
});
const eventAdminSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  start: z.string(),
  end: z.string(),
  capacity: z.number().min(1),
  location: z.string(),
  roomId: z.string().optional().nullable(),
  status: z.enum(['draft', 'published', 'canceled']).optional()
});
const subscriptionAdminSchema = z.object({
  status: z.string().optional(),
  periodEnd: z.string().optional(),
  autoTopUp: z.boolean().optional(),
  planId: z.string().optional()
});
const refundSchema = z.object({ reason: z.string().min(3) });
const affiliateAdminSchema = z.object({
  code: z.string(),
  ownerId: z.string().optional(),
  commissionRate: z.number().min(0).max(1).optional()
});

export const adminRouter = Router();

adminRouter.use(authenticate);
adminRouter.use(requireRole(['ADMIN', 'SUPER_ADMIN', 'STUDIO_MANAGER']));

adminRouter.get('/users', async (req, res, next) => {
  try {
    const users = await adminService.listUsers(
      req.query.q as string | undefined,
      req.query.page ? Number(req.query.page) : 1,
      req.query.pageSize ? Number(req.query.pageSize) : 20
    );
    res.json({ items: users });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/users/:id', async (req, res, next) => {
  try {
    const user = await adminService.updateUser(req.params.id, validate(userPatchSchema, req.body));
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/users/:id/hours', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(hoursSchema, req.body);
    const adjustment = await adminService.adjustHours(req.params.id, body.hours, body.reason, req.user!.id);
    res.json({ message: 'Hours updated', totals: adjustment });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/users/:id/reset-password', (_req, res) => {
  res.json({ message: 'Password reset link sent' });
});

adminRouter.get('/bookings', async (req, res, next) => {
  try {
    const items = await bookingService.list({ roomId: req.query.roomId as string | undefined });
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/rooms', async (req, res, next) => {
  try {
    const body = validate(roomSchema, req.body);
    const room = await adminService.upsertRoom(body);
    res.status(201).json({ room });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/rooms', async (_req, res, next) => {
  try {
    const rooms = await adminService.listRooms();
    res.json({ items: rooms });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/rooms/:id', async (req, res, next) => {
  try {
    const body = validate(roomSchema, { ...req.body, id: req.params.id });
    const room = await adminService.upsertRoom(body);
    res.json({ room });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/rooms/:id/blocks', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(blockSchema, req.body);
    const block = await adminService.addRoomBlock(req.params.id, {
      ...body,
      createdBy: req.user!.id
    });
    res.status(201).json({ block });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/rooms/:id/blocks', async (req, res, next) => {
  try {
    const blocks = await adminService.listRoomBlocks(req.params.id);
    res.json({ items: blocks });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/rooms/:id/opening-hours', async (req, res, next) => {
  try {
    const body = validate(openingHoursSchema, req.body);
    const items = await adminService.saveOpeningHours(req.params.id, body);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/rooms/:id/opening-hours', async (req, res, next) => {
  try {
    const items = await adminService.getOpeningHours(req.params.id);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/plans', async (_req, res, next) => {
  try {
    const items = await adminService.listPlans();
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/subscriptions', async (_req, res, next) => {
  try {
    const items = await adminService.listSubscriptions();
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/subscriptions/:id', async (req, res, next) => {
  try {
    const body = validate(subscriptionAdminSchema, req.body);
    const subscription = await subscriptionService.adminAdjust(req.params.id, body);
    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/plans', async (req, res, next) => {
  try {
    const body = validate(planSchema, req.body);
    const plan = await adminService.upsertPlan(body);
    res.status(201).json({ plan });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/plans/:id', async (req, res, next) => {
  try {
    const body = validate(planSchema, { ...req.body, id: req.params.id });
    const plan = await adminService.upsertPlan(body);
    res.json({ plan });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await adminService.listAuditLogs();
    res.json({ items: logs });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/events', async (_req, res, next) => {
  try {
    const events = await adminService.listEvents();
    res.json({ items: events });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/events/:id/waitlist/:userId/promote', async (req, res, next) => {
  try {
    await eventsService.promoteWaitlist(req.params.id);
    res.json({ message: 'Waitlist evaluated' });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/events/:id/export', async (req, res, next) => {
  try {
    const event = await eventsService.listAdmin({}).then((items) => items.find((item) => item.id === req.params.id));
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    const csv = ['name,email,status', ...event.rsvps.map((r) => `${r.user?.name ?? ''},${r.user?.email ?? ''},${r.status}`)].join('\n');
    res.header('Content-Type', 'text/csv');
    res.send(csv);
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/users/:id/ledger', async (req, res, next) => {
  try {
    const items = await adminService.getUserLedger(req.params.id);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/payments/:id/refund', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(refundSchema, req.body);
    const payment = await paymentService.refundPayment(req.params.id, req.user!.id, body.reason);
    res.json({ payment });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/analytics/overview', async (_req, res, next) => {
  try {
    const data = await adminService.analytics();
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/affiliates', async (_req, res, next) => {
  try {
    const items = await affiliateService.listAffiliates();
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/affiliates', async (req, res, next) => {
  try {
    const body = validate(affiliateAdminSchema, req.body);
    const affiliate = await affiliateService.createAffiliate(body);
    res.status(201).json({ affiliate });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/events', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(eventAdminSchema, req.body);
    const event = await eventsService.createEvent(req.user!.id, body);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/events/:id', async (req, res, next) => {
  try {
    const event = await eventsService.updateEvent(req.params.id, validate(eventAdminSchema.partial(), req.body));
    res.json({ event });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete('/events/:id', async (req, res, next) => {
  try {
    await eventsService.deleteEvent(req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/jobs/renewals', async (_req, res, next) => {
  try {
    await runRenewalOnce();
    res.json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
});
