import { prisma } from '../../prisma/client.js';
import { AppError } from '../../utils/errors.js';
import { determineRsvpStatus, promoteNext } from './event.helpers.js';

export const eventsService = {
  async listUpcoming() {
    return prisma.event.findMany({
      where: { status: 'published', start: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      orderBy: { start: 'asc' },
      include: { rsvps: true, songs: true }
    });
  },

  async listAdmin(params: { status?: string }) {
    return prisma.event.findMany({
      where: params.status ? { status: params.status as any } : undefined,
      orderBy: { start: 'desc' },
      include: { rsvps: { include: { user: true } }, songs: true }
    });
  },

  async createEvent(
    userId: string,
    data: { title: string; description?: string; start: string; end: string; capacity: number; location: string; roomId?: string | null }
  ) {
    return prisma.event.create({
      data: {
        title: data.title,
        description: data.description,
        start: new Date(data.start),
        end: new Date(data.end),
        capacity: data.capacity,
        location: data.location,
        status: 'published',
        roomId: data.roomId ?? null,
        createdById: userId
      }
    });
  },

  async updateEvent(eventId: string, data: Partial<{ title: string; description?: string; start: string; end: string; capacity: number; location: string; status: string; roomId?: string | null }>) {
    const update: Record<string, unknown> = {};
    if (data.title !== undefined) update.title = data.title;
    if (data.description !== undefined) update.description = data.description;
    if (data.start) update.start = new Date(data.start);
    if (data.end) update.end = new Date(data.end);
    if (data.capacity !== undefined) update.capacity = data.capacity;
    if (data.location !== undefined) update.location = data.location;
    if (data.status !== undefined) update.status = data.status;
    if (data.roomId !== undefined) update.roomId = data.roomId;
    return prisma.event.update({ where: { id: eventId }, data: update });
  },

  async deleteEvent(eventId: string) {
    await prisma.event.delete({ where: { id: eventId } });
    return true;
  },

  async rsvp(userId: string, eventId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId }, include: { rsvps: true } });
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    const confirmed = event.rsvps.filter((r) => r.status === 'confirmed').length;
    const { status, waitlistOrder } = determineRsvpStatus(confirmed, event.capacity);
    const existing = event.rsvps.find((r) => r.userId === userId);
    if (existing) {
      return prisma.eventRsvp.update({
        where: { id: existing.id },
        data: { status, waitlistOrder }
      });
    }
    return prisma.eventRsvp.create({
      data: {
        eventId,
        userId,
        status,
        waitlistOrder
      }
    });
  },

  async cancelRsvp(userId: string, eventId: string) {
    const rsvp = await prisma.eventRsvp.findFirst({ where: { eventId, userId } });
    if (!rsvp) {
      throw new AppError('RSVP not found', 404);
    }
    await prisma.eventRsvp.update({ where: { id: rsvp.id }, data: { status: 'cancelled' } });
    await this.promoteWaitlist(eventId);
    return true;
  },

  async submitSong(userId: string, eventId: string, payload: { title: string; notes?: string }) {
    return prisma.eventSongRequest.create({
      data: {
        eventId,
        userId,
        title: payload.title,
        notes: payload.notes
      }
    });
  },

  async promoteWaitlist(eventId: string) {
    const waitlist = await prisma.eventRsvp.findMany({
      where: { eventId, status: 'waitlist' },
      orderBy: { waitlistOrder: 'asc' }
    });
    const promote = promoteNext(waitlist);
    if (promote) {
      await prisma.eventRsvp.update({ where: { id: promote.id }, data: { status: 'confirmed', waitlistOrder: null } });
    }
  }
};
