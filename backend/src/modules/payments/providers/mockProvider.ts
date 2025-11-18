import { CheckoutInput, CheckoutResult, PaymentProvider } from './paymentProvider.js';

export class MockPaymentProvider implements PaymentProvider {
  async createCheckoutSession(_input: CheckoutInput): Promise<CheckoutResult> {
    return { providerSessionId: `mock_${Date.now()}`, clientSecret: 'mock_secret', url: 'https://mock.local/checkout' };
  }

  async constructWebhookEvent(rawBody: Buffer) {
    const parsed = rawBody.length ? JSON.parse(rawBody.toString()) : {};
    return { id: parsed.id ?? `mock_evt_${Date.now()}`, type: parsed.type ?? 'mock', data: parsed };
  }

  async refund() {
    return;
  }
}
