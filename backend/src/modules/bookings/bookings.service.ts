import { prisma } from '../../prisma/client.js';
import { AppError } from '../../utils/errors.js';
import { addHoursToBalance, deductHoursFromBalance } from '../../utils/credits.js';
import { subscriptionService } from '../subscriptions/subscription.service.js';
import {
  validateBookingWindow,
  requiredHoursFromMinutes,
  isRefundEligible,
  ensureWithinOpeningHours
} from './booking.rules.js';

export type BookingPayload = {
  roomId: string;
  start: string;
  end: string;
  type: 'hours' | 'daypass';
};

export const bookingService = {
  async get(id: string) {
    return prisma.booking.findUnique({ where: { id }, include: { room: true, user: true } });
  },

  async list(filters: { roomId?: string }) {
    return prisma.booking.findMany({
      where: {
        ...(filters.roomId ? { roomId: filters.roomId } : {}),
        status: { not: 'CANCELED' }
      },
      include: { room: true, user: true },
      orderBy: { start: 'asc' }
    });
  },

  async listByUser(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: { room: true },
      orderBy: { start: 'desc' }
    });
  },

  async create(userId: string, payload: BookingPayload) {
    const room = await prisma.room.findUnique({ where: { id: payload.roomId }, include: { openingHours: true } });
    if (!room || !room.isActive) {
      throw new AppError('Room not available', 404);
    }
    const start = new Date(payload.start);
    const end = new Date(payload.end);
    const minutes = validateBookingWindow(start, end);
    if (room.openingHours?.length) {
      ensureWithinOpeningHours(room.openingHours, start, end);
    }

    const existing = await prisma.booking.findFirst({
      where: {
        roomId: payload.roomId,
        status: { in: ['HOLD', 'CONFIRMED'] },
        start: { lt: end },
        end: { gt: start }
      }
    });
    if (existing) {
      throw new AppError('Room already booked in that slot', 409);
    }
    const userConflict = await prisma.booking.findFirst({
      where: { userId, status: { in: ['HOLD', 'CONFIRMED'] }, start: { lt: end }, end: { gt: start } }
    });
    if (userConflict) {
      throw new AppError('You already have a booking at that time', 409);
    }
    const block = await prisma.roomBlock.findFirst({
      where: { roomId: payload.roomId, start: { lt: end }, end: { gt: start } }
    });
    if (block) {
      throw new AppError('Room unavailable due to maintenance', 409);
    }

    const eventConflict = await prisma.event.findFirst({
      where: {
        roomId: payload.roomId,
        status: { in: ['published'] },
        start: { lt: end },
        end: { gt: start }
      }
    });
    if (eventConflict) {
      throw new AppError('Room reserved for an event during that time', 409);
    }

    let subscription = null;
    let hoursRequired = requiredHoursFromMinutes(minutes);
    if (payload.type === 'hours') {
      subscription = await subscriptionService.getActiveSubscription(userId);
      if (!subscription) {
        throw new AppError('Active subscription required for hourly bookings', 409);
      }
      if (subscription.plan.hoursPerMonth !== null) {
        const total = await prisma.hourBalance.aggregate({
          where: { userId },
          _sum: { hoursAvailable: true }
        });
        if (!total._sum.hoursAvailable || Number(total._sum.hoursAvailable) < hoursRequired) {
          throw new AppError('Not enough hours remaining', 409);
        }
      }
    } else if (payload.type === 'daypass' && room.dayPassLimit) {
      const startDate = new Date(start);
      startDate.setUTCHours(0, 0, 0, 0);
      const nextDate = new Date(startDate);
      nextDate.setUTCDate(startDate.getUTCDate() + 1);
      const dayPasses = await prisma.booking.count({
        where: {
          roomId: room.id,
          type: 'daypass',
          status: { in: ['CONFIRMED', 'HOLD'] },
          start: { gte: startDate, lt: nextDate }
        }
      });
      if (dayPasses >= room.dayPassLimit) {
        throw new AppError('Day pass limit reached for this room', 409);
      }
    }

    const booking = await prisma.booking.create({
      data: {
        userId,
        roomId: payload.roomId,
        start,
        end,
        type: payload.type,
        status: 'CONFIRMED',
        source: 'member'
      },
      include: { room: true }
    });

    if (payload.type === 'hours' && subscription?.plan.hoursPerMonth !== null) {
      try {
        await deductHoursFromBalance({
          userId,
          hours: hoursRequired,
          source: 'monthly',
          reason: `Booking ${booking.room.name}`,
          bookingId: booking.id
        });
      } catch (error) {
        await prisma.booking.delete({ where: { id: booking.id } });
        throw error;
      }
    }

    return booking;
  },

  async cancelBooking(userId: string, bookingId: string, role: string) {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      throw new AppError('Booking not found', 404);
    }
    if (booking.userId !== userId && role === 'MEMBER') {
      throw new AppError('Cannot cancel another member booking', 403);
    }
    if (booking.status === 'CANCELED') {
      return booking;
    }
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELED' }
    });

    const shouldRefund = booking.type === 'hours' && (isRefundEligible(booking.start) || role !== 'MEMBER');
    if (shouldRefund) {
      const minutes = (booking.end.getTime() - booking.start.getTime()) / 60000;
      const hours = requiredHoursFromMinutes(minutes);
      await addHoursToBalance({
        userId: booking.userId,
        hours,
        source: 'credit',
        reason: role === 'MEMBER' ? 'Booking cancellation refund' : 'Admin override refund',
        bookingId: booking.id
      });
    }
    return updated;
  },

  async getRoomAvailability(roomId: string, date?: string) {
    const day = date ? new Date(date) : new Date();
    const startOfDay = new Date(day);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
    const [bookings, blocks, events, openingHours] = await Promise.all([
      prisma.booking.findMany({
        where: { roomId, start: { gte: startOfDay, lt: endOfDay }, status: { in: ['CONFIRMED', 'HOLD'] } },
        orderBy: { start: 'asc' }
      }),
      prisma.roomBlock.findMany({ where: { roomId, start: { lt: endOfDay }, end: { gt: startOfDay } } }),
      prisma.event.findMany({
        where: { roomId, status: 'published', start: { lt: endOfDay }, end: { gt: startOfDay } },
        orderBy: { start: 'asc' }
      }),
      prisma.roomOpeningHour.findMany({ where: { roomId } })
    ]);
    return { bookings, blocks, events, openingHours };
  }
};
