export type CheckoutInput = {
  amount: number;
  currency?: string;
  metadata: Record<string, unknown>;
  mode: 'payment' | 'subscription';
  successUrl?: string;
  cancelUrl?: string;
  description?: string;
  customerEmail?: string;
};

export type CheckoutResult = {
  providerSessionId: string;
  clientSecret?: string | null;
  url?: string | null;
};

export interface PaymentProvider {
  createCheckoutSession(input: CheckoutInput): Promise<CheckoutResult>;
  constructWebhookEvent(rawBody: Buffer, signature?: string): Promise<{ id: string; type: string; data: any }>;
  refund(reference: { paymentIntentId?: string; chargeId?: string; amount?: number }): Promise<void>;
}
