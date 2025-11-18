export const BOOKING_CONSTANTS = {
  minMinutes: 60,
  maxMinutes: 6 * 60,
  cancellationCutoffHours: 24,
  refundWindowHours: 24
};

export const CREDIT_RULES = {
  allowNegativeBalance: false,
  negativeHoursLimit: -2,
  downgradeCapHours: 8
};

export const SUBSCRIPTION_PLANS = [
  { slug: 'basic', name: 'Basic', hours: 8, price: 14900 },
  { slug: 'pro', name: 'Pro', hours: 20, price: 24900 },
  { slug: 'unlimited', name: 'Unlimited', hours: null, price: 34900 },
  { slug: 'premium', name: 'Premium', hours: null, price: 49900 }
];
