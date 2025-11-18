import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../../middleware/auth.js';
import { bookingService } from './bookings.service.js';
import { validate } from '../../utils/validation.js';

const createSchema = z.object({
  roomId: z.string(),
  start: z.string(),
  end: z.string(),
  type: z.enum(['hours', 'daypass'])
});

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/', async (req, res, next) => {
  try {
    const items = await bookingService.list({ roomId: req.query.roomId as string | undefined });
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

bookingRouter.get('/me', async (req: AuthRequest, res, next) => {
  try {
    const items = await bookingService.listByUser(req.user!.id);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

bookingRouter.post('/', async (req: AuthRequest, res, next) => {
  try {
    const body = validate(createSchema, req.body);
    const booking = await bookingService.create(req.user!.id, body);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
});

bookingRouter.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(req.user!.id, req.params.id, req.user!.role);
    res.json({ booking });
  } catch (error) {
    next(error);
  }
});

bookingRouter.get('/:id', async (req, res, next) => {
  try {
    const booking = await bookingService.get(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json({ booking });
  } catch (error) {
    next(error);
  }
});
