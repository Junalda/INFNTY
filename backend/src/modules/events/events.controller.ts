import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest, requireRole } from '../../middleware/auth.js';
import { eventsService } from './events.service.js';
import { validate } from '../../utils/validation.js';

const createSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  start: z.string(),
  end: z.string(),
  capacity: z.number().min(1),
  location: z.string(),
  roomId: z.string().optional().nullable()
});

const songSchema = z.object({ title: z.string(), notes: z.string().optional() });
const updateSchema = createSchema.partial().extend({ status: z.enum(['draft', 'published', 'canceled']).optional() });

export const eventsRouter = Router();

eventsRouter.get('/events/upcoming', authenticate, async (_req, res, next) => {
  try {
    const events = await eventsService.listUpcoming();
    res.json({ items: events });
  } catch (error) {
    next(error);
  }
});

eventsRouter.post('/events', authenticate, requireRole(['ADMIN', 'SUPER_ADMIN', 'STUDIO_MANAGER']), async (req: AuthRequest, res, next) => {
  try {
    const body = validate(createSchema, req.body);
    const event = await eventsService.createEvent(req.user!.id, body);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
});

eventsRouter.get('/admin/events', authenticate, requireRole(['ADMIN', 'SUPER_ADMIN', 'STUDIO_MANAGER']), async (req, res, next) => {
  try {
    const items = await eventsService.listAdmin({ status: req.query.status as string | undefined });
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

eventsRouter.patch('/events/:id', authenticate, requireRole(['ADMIN', 'SUPER_ADMIN', 'STUDIO_MANAGER']), async (req, res, next) => {
  try {
    const body = validate(updateSchema, req.body);
    const event = await eventsService.updateEvent(req.params.id, body);
    res.json({ event });
  } catch (error) {
    next(error);
  }
});

eventsRouter.delete('/events/:id', authenticate, requireRole(['ADMIN', 'SUPER_ADMIN', 'STUDIO_MANAGER']), async (req, res, next) => {
  try {
    await eventsService.deleteEvent(req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

eventsRouter.post('/events/:id/rsvp', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const rsvp = await eventsService.rsvp(req.user!.id, req.params.id);
    res.json({ rsvp });
  } catch (error) {
    next(error);
  }
});

eventsRouter.delete('/events/:id/rsvp', authenticate, async (req: AuthRequest, res, next) => {
  try {
    await eventsService.cancelRsvp(req.user!.id, req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

eventsRouter.post('/events/:id/songs', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const body = validate(songSchema, req.body);
    const song = await eventsService.submitSong(req.user!.id, req.params.id, body);
    res.status(201).json({ song });
  } catch (error) {
    next(error);
  }
});

eventsRouter.post('/events/:id/request-song', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const body = validate(songSchema, req.body);
    const song = await eventsService.submitSong(req.user!.id, req.params.id, body);
    res.status(201).json({ song });
  } catch (error) {
    next(error);
  }
});
