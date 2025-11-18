import { prisma } from '../../prisma/client.js';
import { AppError } from '../../utils/errors.js';
import { env } from '../../config/env.js';
import { addHoursToBalance, deductHoursFromBalance } from '../../utils/credits.js';
import { subscriptionService } from '../subscriptions/subscription.service.js';
import { getPaymentProvider } from './providers/providerFactory.js';
import { affiliateService } from '../affiliates/affiliate.service.js';

const DEFAULT_TOPUP_RATE_CENTS = 3000;

type CheckoutPayload = {
  type: 'subscription' | 'topup' | 'event';
  amount?: number;
  hours?: number;
  referenceId?: string;
};

async function log(paymentId: string, status: string, event: string, metadata?: unknown, providerEventId?: string) {
  await prisma.paymentLog.create({
    data: { paymentId, status: status as any, event, metadata: metadata ?? null, providerEventId }
  });
}

function determineStatus(eventType: string, payloadStatus?: string) {
  if (payloadStatus) return payloadStatus;
  if (eventType.includes('failed')) return 'failed';
  if (eventType.includes('refund')) return 'refunded';
  return 'succeeded';
}

export const paymentService = {
  async createCheckout(userId: string, payload: CheckoutPayload) {
    let amount = payload.amount ?? 0;
    if (payload.type === 'topup') {
      if (!payload.hours) {
        throw new AppError('Hours required for top ups', 400);
      }
      if (!amount) {
        amount = payload.hours * DEFAULT_TOPUP_RATE_CENTS;
      }
    }

    if (!amount) {
      amount = 1000;
    }
    const payment = await prisma.payment.create({
      data: {
        userId,
        amount,
        status: 'pending',
        method: env.paymentProvider,
        metadata: {
          type: payload.type,
          referenceId: payload.referenceId ?? null,
          hours: payload.hours ?? null
        }
      }
    });
    const provider = getPaymentProvider();
    const session = await provider.createCheckoutSession({
      amount,
      mode: payload.type === 'subscription' ? 'subscription' : 'payment',
      metadata: { ...payment.metadata, paymentId: payment.id },
      description: `${payload.type} checkout`,
      currency: 'eur'
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: { metadata: { ...payment.metadata, providerSessionId: session.providerSessionId } }
    });
    await log(payment.id, 'pending', 'checkout_created', payload);
    return {
      paymentId: payment.id,
      clientSecret: session.clientSecret ?? `${env.paymentProviderKey}_${payment.id}`,
      url: session.url,
      status: payment.status
    };
  },

  async handleWebhook(payload: any, signature?: string, rawBody?: Buffer) {
    const provider = getPaymentProvider();
    const bodyBuffer = rawBody ?? Buffer.from(JSON.stringify(payload ?? {}));
    const event = await provider.constructWebhookEvent(bodyBuffer, signature);
    const data = event.data ?? payload;
    const metadata = (data?.metadata ?? payload?.metadata ?? {}) as Record<string, unknown>;
    const paymentId = (metadata.paymentId as string) ?? payload?.paymentId;
    if (!paymentId) {
      throw new AppError('Payment identifier missing', 400);
    }
    const existing = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!existing) {
      throw new AppError('Payment not found', 404);
    }
    if (event.id) {
      const logged = await prisma.paymentLog.findUnique({ where: { providerEventId: event.id } });
      if (logged) {
        return existing;
      }
    }
    const nextStatus = determineStatus(event.type ?? 'webhook', (data?.status as string) ?? payload?.status);
    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: { status: nextStatus as any, invoiceUrl: data?.invoice ?? existing.invoiceUrl }
    });
    await log(payment.id, nextStatus, event.type ?? 'webhook', data, event.id);
    const hoursPurchased = typeof metadata.hours === 'number' ? metadata.hours : null;
    if (nextStatus === 'succeeded' && metadata?.type === 'topup' && hoursPurchased && hoursPurchased > 0) {
      await addHoursToBalance({
        userId: payment.userId,
        hours: hoursPurchased,
        source: 'topup',
        reason: 'Member top-up purchase',
        metadata: { paymentId: payment.id }
      });
    }
    if (metadata?.type === 'subscription' && metadata.referenceId) {
      if (nextStatus === 'succeeded') {
        await subscriptionService.handlePaymentSuccess(metadata.referenceId as string);
        await affiliateService.recordCommission(payment.userId, payment.id, payment.amount);
      } else {
        await subscriptionService.handlePaymentFailure(metadata.referenceId as string);
      }
    }
    return payment;
  },

  async refundPayment(paymentId: string, actorId: string, reason: string) {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new AppError('Payment not found', 404);
    }
    if (payment.status !== 'succeeded') {
      throw new AppError('Only succeeded payments can be refunded', 409);
    }
    const metadata = (payment.metadata ?? {}) as Record<string, unknown>;
    const provider = getPaymentProvider();
    await provider.refund({ paymentIntentId: metadata.paymentIntentId as string | undefined, chargeId: metadata.chargeId as string | undefined, amount: payment.amount });
    await prisma.payment.update({ where: { id: payment.id }, data: { status: 'refunded' } });
    await log(payment.id, 'refunded', 'admin_refund', { actorId, reason });
    if (metadata?.type === 'topup' && typeof metadata.hours === 'number') {
      await deductHoursFromBalance({
        userId: payment.userId,
        hours: metadata.hours,
        source: 'topup',
        reason: `Refund for payment ${payment.id}`
      });
    }
    return payment;
  }
};
