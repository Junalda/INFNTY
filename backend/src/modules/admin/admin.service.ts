import { prisma } from '../../prisma/client.js';
import { addHoursToBalance, deductHoursFromBalance } from '../../utils/credits.js';
import { AppError } from '../../utils/errors.js';

async function audit(actorId: string, action: string, entityType: string, entityId: string, metadata?: unknown) {
  await prisma.auditLog.create({
    data: { actorId, action, entityType, entityId, metadata: metadata ?? null }
  });
}

export const adminService = {
  async listUsers(query?: string, page = 1, pageSize = 20) {
    return prisma.user.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } }
            ]
          }
        : undefined,
      include: {
        hourBalances: true,
        subscriptions: { include: { plan: true }, orderBy: { createdAt: 'desc' }, take: 1 }
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' }
    });
  },

  async updateUser(userId: string, data: Partial<{ name: string; phone: string; status: string; role: string }>) {
    const updateData: Record<string, unknown> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.role !== undefined) updateData.role = data.role;
    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData
    });
    return user;
  },

  async adjustHours(userId: string, hours: number, reason: string, actorId: string) {
    if (!hours) {
      throw new AppError('Hours must be non-zero', 400);
    }
    if (hours > 0) {
      await addHoursToBalance({ userId, hours, source: 'credit', reason, metadata: { admin: true }, adminId: actorId });
    } else {
      await deductHoursFromBalance({ userId, hours: Math.abs(hours), source: 'credit', reason, adminId: actorId });
    }
    await audit(actorId, 'adjust_hours', 'user', userId, { hours, reason });
    const total = await prisma.hourBalance.aggregate({
      where: { userId },
      _sum: { hoursAvailable: true }
    });
    return { totalHours: Number(total._sum.hoursAvailable ?? 0) };
  },

  async listPlans() {
    return prisma.plan.findMany({ orderBy: { monthlyPrice: 'asc' } });
  },

  async listSubscriptions() {
    return prisma.subscription.findMany({
      include: { plan: true, user: true },
      orderBy: { updatedAt: 'desc' },
      take: 100
    });
  },

  async upsertPlan(data: { id?: string; name: string; slug: string; monthlyPrice: number; hoursPerMonth: number | null }) {
    if (data.id) {
      return prisma.plan.update({
        where: { id: data.id },
        data: {
          name: data.name,
          slug: data.slug,
          monthlyPrice: data.monthlyPrice,
          hoursPerMonth: data.hoursPerMonth
        }
      });
    }
    return prisma.plan.create({
      data: {
        name: data.name,
        slug: data.slug,
        monthlyPrice: data.monthlyPrice,
        hoursPerMonth: data.hoursPerMonth
      }
    });
  },

  async listRooms() {
    return prisma.room.findMany({ include: { blocks: true } });
  },

  async upsertRoom(data: { id?: string; name: string; location: string; capacity: number; equipment?: Record<string, unknown>; dayPassLimit?: number | null }) {
    if (data.id) {
      const room = await prisma.room.update({
        where: { id: data.id },
        data: {
          name: data.name,
          location: data.location,
          capacity: data.capacity,
          equipment: data.equipment ?? null,
          dayPassLimit: data.dayPassLimit ?? null
        }
      });
      await audit('system', 'update_room', 'room', room.id, data);
      return room;
    }
    const room = await prisma.room.create({
      data: {
        name: data.name,
        location: data.location,
        capacity: data.capacity,
        equipment: data.equipment ?? null,
        dayPassLimit: data.dayPassLimit ?? null
      }
    });
    await audit('system', 'create_room', 'room', room.id, data);
    return room;
  },

  async addRoomBlock(roomId: string, payload: { start: string; end: string; reason: string; createdBy: string }) {
    const block = await prisma.roomBlock.create({
      data: {
        roomId,
        start: new Date(payload.start),
        end: new Date(payload.end),
        reason: payload.reason,
        createdBy: payload.createdBy
      }
    });
    await audit(payload.createdBy, 'room_block', 'room', roomId, payload);
    return block;
  },

  async listRoomBlocks(roomId: string) {
    return prisma.roomBlock.findMany({ where: { roomId }, orderBy: { start: 'desc' } });
  },

  async saveOpeningHours(roomId: string, hours: Array<{ dayOfWeek: number; openMinutes: number; closeMinutes: number }>) {
    await prisma.roomOpeningHour.deleteMany({ where: { roomId } });
    if (hours.length) {
      await prisma.roomOpeningHour.createMany({
        data: hours.map((entry) => ({ ...entry, roomId }))
      });
    }
    return prisma.roomOpeningHour.findMany({ where: { roomId }, orderBy: { dayOfWeek: 'asc' } });
  },

  async getOpeningHours(roomId: string) {
    return prisma.roomOpeningHour.findMany({ where: { roomId }, orderBy: { dayOfWeek: 'asc' } });
  },

  async listAuditLogs() {
    return prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  },

  async listEvents() {
    return prisma.event.findMany({ orderBy: { start: 'desc' }, include: { rsvps: true } });
  },

  async getUserLedger(userId: string) {
    return prisma.creditLedger.findMany({
      where: { userId },
      include: { booking: true },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
  },

  async analytics() {
    const [bookingCounts, revenue] = await Promise.all([
      prisma.booking.groupBy({ by: ['roomId'], _count: { _all: true } }),
      prisma.payment.groupBy({ by: ['method'], _sum: { amount: true } })
    ]);
    return { bookingCounts, revenue };
  }
};
