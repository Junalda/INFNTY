import { subscriptionService } from '../modules/subscriptions/subscription.service.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let interval: NodeJS.Timeout | null = null;

export function startSubscriptionRenewalJob() {
  if (env.nodeEnv === 'test') return;
  if (interval) return;
  const cadenceMs = Math.max(env.renewalIntervalMinutes, 5) * 60 * 1000;
  interval = setInterval(async () => {
    try {
      await subscriptionService.runRenewals();
    } catch (error) {
      logger.error('Subscription renewal job failed', { error });
    }
  }, cadenceMs);
  logger.info('Subscription renewal job scheduled', { cadenceMinutes: cadenceMs / 60000 });
}

export async function runRenewalOnce() {
  await subscriptionService.runRenewals();
}
