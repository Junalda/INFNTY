import { prisma } from '../../prisma/client.js';
import { AppError } from '../../utils/errors.js';
import { SUBSCRIPTION_PLANS } from '../../utils/constants.js';
import { addHoursToBalance, getRemainingHours } from '../../utils/credits.js';
import { nextPeriodWindow, planAllowsUnlimited, determineChangeType, shouldRollover } from './subscription.helpers.js';
import { logger } from '../../utils/logger.js';

let plansSeeded = false;

async function ensurePlanCatalog() {
  if (plansSeeded) return;
  await Promise.all(
    SUBSCRIPTION_PLANS.map((plan) =>
      prisma.plan.upsert({
        where: { slug: plan.slug },
        update: {
          name: plan.name,
          monthlyPrice: plan.price,
          hoursPerMonth: plan.hours
        },
        create: {
          name: plan.name,
          slug: plan.slug,
          monthlyPrice: plan.price,
          hoursPerMonth: plan.hours,
          description: `${plan.name} plan`,
          perks: { included: ['24/7 access', 'Priority support'] }
        }
      })
    )
  );
  plansSeeded = true;
}

async function resolvePlan(identifier: { planId?: string; planSlug?: string }) {
  await ensurePlanCatalog();
  if (identifier.planId) {
    const plan = await prisma.plan.findUnique({ where: { id: identifier.planId } });
    if (plan) return plan;
  }
  if (identifier.planSlug) {
    const plan = await prisma.plan.findUnique({ where: { slug: identifier.planSlug } });
    if (plan) return plan;
  }
  throw new AppError('Plan not found', 404);
}

async function recordHistory(subscriptionId: string, planId: string, action: string, status: string, metadata?: unknown) {
  await prisma.subscriptionHistory.create({
    data: { subscriptionId, planId, action, status: status as any, metadata: metadata ?? null }
  });
}

export const subscriptionService = {
  async getActiveSubscription(userId: string) {
    await ensurePlanCatalog();
    return prisma.subscription.findFirst({
      where: { userId, status: { in: ['ACTIVE', 'TRIALING'] } },
      include: { plan: true }
    });
  },

  async startSubscription(userId: string, input: { planId?: string; planSlug?: string }) {
    const plan = await resolvePlan(input);
    const { start, end } = nextPeriodWindow();
    const previous = await prisma.subscription.findFirst({
      where: { userId, status: { in: ['ACTIVE', 'TRIALING'] } }
    });
    if (previous) {
      await prisma.subscription.update({ where: { id: previous.id }, data: { status: 'CANCELED' } });
    }

    const subscription = await prisma.subscription.create({
      data: {
        userId,
        planId: plan.id,
        status: 'ACTIVE',
        periodStart: start,
        periodEnd: end,
        renewsAt: end
      },
      include: { plan: true }
    });

    await recordHistory(subscription.id, plan.id, 'start', subscription.status);

    if (!planAllowsUnlimited(plan.hoursPerMonth ?? null)) {
      await addHoursToBalance({
        userId,
        hours: plan.hoursPerMonth ?? 0,
        source: 'monthly',
        reason: `Monthly allocation for ${plan.name}`,
        metadata: { planId: plan.id }
      });
    }

    return subscription;
  },

  async changePlan(userId: string, input: { planId?: string; planSlug?: string }) {
    const current = await this.getActiveSubscription(userId);
    if (!current) {
      throw new AppError('No active subscription to change', 409);
    }
    const nextPlan = await resolvePlan(input);
    const subscription = await prisma.subscription.update({
      where: { id: current.id },
      data: { planId: nextPlan.id },
      include: { plan: true }
    });
    await recordHistory(subscription.id, nextPlan.id, determineChangeType(current.planId, nextPlan.id), subscription.status, {
      previousPlanId: current.planId
    });
    if (!planAllowsUnlimited(nextPlan.hoursPerMonth ?? null)) {
      await addHoursToBalance({
        userId,
        hours: nextPlan.hoursPerMonth ?? 0,
        source: 'monthly',
        reason: `Plan change allocation to ${nextPlan.name}`,
        metadata: { change: true }
      });
    }
    return subscription;
  },

  async adminAdjust(subscriptionId: string, data: Partial<{ status: string; periodEnd: string; autoTopUp: boolean; planId: string }>) {
    const subscription = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!subscription) {
      throw new AppError('Subscription not found', 404);
    }
    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: (data.status as any) ?? subscription.status,
        periodEnd: data.periodEnd ? new Date(data.periodEnd) : subscription.periodEnd,
        autoTopUp: data.autoTopUp ?? subscription.autoTopUp,
        planId: data.planId ?? subscription.planId
      },
      include: { plan: true }
    });
    await recordHistory(updated.id, updated.planId, 'admin_adjustment', updated.status, data);
    return updated;
  },

  async getSubscriptionSummary(userId: string) {
    const subscription = await this.getActiveSubscription(userId);
    const remaining = await getRemainingHours(userId);
    return { subscription, remainingHours: remaining };
  },

  async cancelSubscription(userId: string, reason?: string) {
    const current = await this.getActiveSubscription(userId);
    if (!current) {
      throw new AppError('No active subscription', 409);
    }
    const updated = await prisma.subscription.update({
      where: { id: current.id },
      data: { status: 'CANCELED', renewsAt: null }
    });
    await recordHistory(updated.id, updated.planId, 'cancel', updated.status, { reason });
    return updated;
  },

  async resumeSubscription(userId: string) {
    const subscription = await prisma.subscription.findFirst({
      where: { userId, status: 'CANCELED' },
      orderBy: { updatedAt: 'desc' }
    });
    if (!subscription) {
      throw new AppError('No canceled subscription to resume', 409);
    }
    const { start, end } = nextPeriodWindow();
    const resumed = await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'ACTIVE', periodStart: start, periodEnd: end, renewsAt: end }
    });
    await recordHistory(resumed.id, resumed.planId, 'resume', resumed.status);
    return resumed;
  },

  async handlePaymentSuccess(subscriptionId: string) {
    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { status: 'ACTIVE' }
    });
    await recordHistory(subscription.id, subscription.planId, 'payment_succeeded', subscription.status);
    return subscription;
  },

  async handlePaymentFailure(subscriptionId: string) {
    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { status: 'PAST_DUE' }
    });
    await recordHistory(subscription.id, subscription.planId, 'payment_failed', subscription.status);
    return subscription;
  },

  async runRenewals(now = new Date()) {
    const due = await prisma.subscription.findMany({
      where: {
        status: { in: ['ACTIVE', 'TRIALING', 'PAST_DUE'] },
        renewsAt: { lte: now }
      },
      include: { plan: true }
    });
    for (const subscription of due) {
      if (subscription.status === 'PAST_DUE') {
        const pastDueHours = now.getTime() - subscription.renewsAt!.getTime();
        if (pastDueHours > 48 * 3600000) {
          await prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'CANCELED', renewsAt: null } });
          await recordHistory(subscription.id, subscription.planId, 'auto_cancel', 'CANCELED', { reason: 'payment_failed' });
          continue;
        }
      }

      const { start, end } = nextPeriodWindow(subscription.renewsAt ?? now);
      const rollover = planAllowsUnlimited(subscription.plan.hoursPerMonth ?? null)
        ? 0
        : shouldRollover(await getRemainingHours(subscription.userId), subscription.plan.rolloverCapHours);
      if (rollover > 0) {
        await addHoursToBalance({
          userId: subscription.userId,
          hours: rollover,
          source: 'rollover',
          reason: 'Monthly rollover',
          metadata: { subscriptionId: subscription.id }
        });
      }
      if (!planAllowsUnlimited(subscription.plan.hoursPerMonth ?? null)) {
        await addHoursToBalance({
          userId: subscription.userId,
          hours: subscription.plan.hoursPerMonth ?? 0,
          source: 'monthly',
          reason: 'Monthly renewal allocation',
          metadata: { subscriptionId: subscription.id }
        });
      }
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'ACTIVE',
          periodStart: start,
          periodEnd: end,
          renewsAt: end
        }
      });
      await recordHistory(subscription.id, subscription.planId, 'renewal', 'ACTIVE');
      logger.info('Processed subscription renewal', { subscriptionId: subscription.id });
    }
  }
};
