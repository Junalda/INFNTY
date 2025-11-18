import { Express, Request, Response } from 'express';
import { authRouter } from '../modules/auth/auth.controller.js';
import { memberRouter } from '../modules/member/member.controller.js';
import { bookingRouter } from '../modules/bookings/bookings.controller.js';
import { adminRouter } from '../modules/admin/admin.controller.js';
import { subscriptionRouter } from '../modules/subscriptions/subscription.controller.js';
import { eventsRouter } from '../modules/events/events.controller.js';
import { paymentRouter } from '../modules/payments/payment.controller.js';
import { affiliateRouter } from '../modules/affiliates/affiliate.controller.js';
import { authenticate } from '../middleware/auth.js';
import { bookingService } from '../modules/bookings/bookings.service.js';
import { adminService } from '../modules/admin/admin.service.js';

export function registerRoutes(app: Express) {
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'infnty-backend', timezone: 'Europe/Amsterdam' });
  });

  app.use('/auth', authRouter);
  app.use('/me', memberRouter);
  app.use('/bookings', bookingRouter);
  app.use('/admin', adminRouter);
  app.use('/subscriptions', subscriptionRouter);
  app.use('/', eventsRouter);
  app.use('/', paymentRouter);
  app.use('/', affiliateRouter);
  app.get('/rooms/:id/availability', authenticate, async (req, res, next) => {
    try {
      const items = await bookingService.getRoomAvailability(req.params.id, req.query.date as string | undefined);
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });
  app.get('/rooms', authenticate, async (_req, res, next) => {
    try {
      const rooms = await adminService.listRooms();
      res.json({ items: rooms });
    } catch (error) {
      next(error);
    }
  });
}
