import Stripe from 'stripe';
import { env } from '../../../config/env.js';
import { CheckoutInput, CheckoutResult, PaymentProvider } from './paymentProvider.js';

const stripe = env.stripeSecretKey
  ? new Stripe(env.stripeSecretKey, { apiVersion: '2023-10-16' })
  : null;

export class StripePaymentProvider implements PaymentProvider {
  async createCheckoutSession(input: CheckoutInput): Promise<CheckoutResult> {
    if (!stripe) {
      return { providerSessionId: 'mock-session', clientSecret: null, url: null };
    }
    const session = await stripe.checkout.sessions.create({
      mode: input.mode === 'subscription' ? 'subscription' : 'payment',
      success_url: input.successUrl ?? 'https://example.com/success',
      cancel_url: input.cancelUrl ?? 'https://example.com/cancel',
      customer_email: input.customerEmail,
      line_items: [
        {
          price_data: {
            currency: input.currency ?? 'eur',
            product_data: { name: input.description ?? 'INFNTY Hub' },
            unit_amount: input.amount
          },
          quantity: 1
        }
      ],
      metadata: input.metadata
    });
    return { providerSessionId: session.id, clientSecret: session.client_secret, url: session.url };
  }

  async constructWebhookEvent(rawBody: Buffer, signature?: string) {
    if (!stripe || !env.stripeWebhookSecret) {
      return { id: 'mock-event', type: 'mock', data: JSON.parse(rawBody.toString() || '{}') };
    }
    const event = stripe.webhooks.constructEvent(rawBody, signature ?? '', env.stripeWebhookSecret);
    return { id: event.id, type: event.type, data: event.data.object };
  }

  async refund(reference: { paymentIntentId?: string; chargeId?: string; amount?: number }) {
    if (!stripe) return;
    await stripe.refunds.create({
      payment_intent: reference.paymentIntentId,
      charge: reference.chargeId,
      amount: reference.amount
    });
  }
}
