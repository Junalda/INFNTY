import { Prisma } from '@prisma/client';
import { prisma } from '../../prisma/client.js';
import { AppError } from '../../utils/errors.js';
import { computeCommission } from './affiliate.helpers.js';

const Decimal = Prisma.Decimal;

function periodBounds(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
  return { start, end };
}

export const affiliateService = {
  async createAffiliate(payload: { code: string; ownerId?: string; commissionRate?: number }) {
    return prisma.affiliate.create({
      data: {
        code: payload.code.toLowerCase(),
        ownerId: payload.ownerId ?? null,
        commissionRate: new Decimal(payload.commissionRate ?? 0.2)
      }
    });
  },

  async linkUserToAffiliate(userId: string, code: string) {
    const affiliate = await prisma.affiliate.findUnique({ where: { code: code.toLowerCase() } });
    if (!affiliate || !affiliate.active) {
      throw new AppError('Affiliate code not found', 404);
    }
    return prisma.affiliateReferral.upsert({
      where: { userId },
      create: { userId, affiliateId: affiliate.id },
      update: { affiliateId: affiliate.id }
    });
  },

  async recordCommission(userId: string, paymentId: string, amountCents: number) {
    const referral = await prisma.affiliateReferral.findFirst({
      where: { userId },
      include: { affiliate: true }
    });
    if (!referral) return;
    const { start, end } = periodBounds();
    const commissionAmount = new Decimal(computeCommission(amountCents, Number(referral.affiliate.commissionRate)));
    await prisma.affiliateCommission.create({
      data: {
        affiliateId: referral.affiliateId,
        referralId: referral.id,
        paymentId,
        amount: commissionAmount,
        periodStart: start,
        periodEnd: end
      }
    });
  },

  async listAffiliates() {
    return prisma.affiliate.findMany({
      include: {
        referrals: true,
        commissions: true
      },
      orderBy: { createdAt: 'desc' }
    });
  },

  async getAffiliateDashboard(ownerId: string) {
    const affiliate = await prisma.affiliate.findFirst({
      where: { ownerId },
      include: { referrals: true }
    });
    if (!affiliate) {
      throw new AppError('Affiliate not found', 404);
    }
    const commissions = await prisma.affiliateCommission.aggregate({
      where: { affiliateId: affiliate.id },
      _sum: { amount: true }
    });
    return {
      affiliate,
      totals: { earned: Number(commissions._sum.amount ?? 0) }
    };
  }
};
