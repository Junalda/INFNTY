import { prisma } from '../../prisma/client.js';
import { subscriptionService } from '../subscriptions/subscription.service.js';

export const memberService = {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User not found');
    }
    const balance = await prisma.hourBalance.findMany({ where: { userId } });
    const subscription = await subscriptionService.getSubscriptionSummary(userId);
    const { password, ...safeUser } = user as typeof user & { password?: string };
    return {
      user: safeUser,
      balance: balance.map((entry) => ({
        ...entry,
        hoursAvailable: Number(entry.hoursAvailable)
      })),
      subscription
    };
  },

  async getBookings(userId: string) {
    return prisma.booking.findMany({ where: { userId }, orderBy: { start: 'asc' }, include: { room: true } });
  },

  async getInvoices(userId: string) {
    return prisma.payment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  },

  async getCreditLedger(userId: string) {
    const ledger = await prisma.creditLedger.findMany({
      where: { userId },
      include: { booking: { include: { room: true } }, admin: true },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    return ledger.map((entry) => ({
      ...entry,
      delta: Number(entry.delta),
      booking: entry.booking
        ? { id: entry.booking.id, room: entry.booking.room?.name, start: entry.booking.start }
        : null,
      admin: entry.admin ? { id: entry.admin.id, name: entry.admin.name } : null
    }));
  },

  async listEvents(userId: string) {
    return prisma.event.findMany({
      where: { status: 'published' },
      orderBy: { start: 'asc' },
      include: {
        rsvps: { where: { userId } },
        songs: true
      }
    });
  },

  async getAffiliateSummary(userId: string) {
    const affiliate = await prisma.affiliate.findFirst({
      where: { ownerId: userId },
      include: { referrals: true }
    });
    if (!affiliate) return null;
    const commissions = await prisma.affiliateCommission.aggregate({
      where: { affiliateId: affiliate.id },
      _sum: { amount: true }
    });
    return {
      affiliate: {
        code: affiliate.code,
        commissionRate: Number(affiliate.commissionRate),
        referrals: affiliate.referrals.length
      },
      totals: {
        earned: Number(commissions._sum.amount ?? 0)
      }
    };
  }
};
