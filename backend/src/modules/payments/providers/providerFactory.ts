import { env } from '../../../config/env.js';
import { PaymentProvider } from './paymentProvider.js';
import { StripePaymentProvider } from './stripeProvider.js';
import { MockPaymentProvider } from './mockProvider.js';

let provider: PaymentProvider | null = null;

export function getPaymentProvider() {
  if (!provider) {
    provider = env.paymentProvider === 'stripe' ? new StripePaymentProvider() : new MockPaymentProvider();
  }
  return provider;
}
