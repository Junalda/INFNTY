import dotenv from 'dotenv';

dotenv.config();

function required(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL', 'postgres://postgres:postgres@postgres:5432/infnty'),
  jwtSecret: required('JWT_SECRET', 'dev-secret'),
  tokenExpiresIn: process.env.TOKEN_EXPIRES_IN ?? '1d',
  paymentProviderKey: required('PAYMENT_PROVIDER_KEY', 'mock-key'),
  paymentWebhookSecret: required('PAYMENT_WEBHOOK_SECRET', 'mock-secret'),
  paymentProvider: process.env.PAYMENT_PROVIDER ?? 'stripe',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  allowNegativeBalance: process.env.ALLOW_NEGATIVE_BALANCE === 'true',
  renewalIntervalMinutes: Number(process.env.RENEWAL_INTERVAL_MINUTES ?? 60),
  nodeEnv: process.env.NODE_ENV ?? 'development'
};
