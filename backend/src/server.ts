import app from './app.js';
import { env } from './config/env.js';
import { startSubscriptionRenewalJob } from './jobs/subscriptionRenewal.job.js';

app.listen(env.port, () => {
  console.log(`INFNTY Hub backend running on port ${env.port}`);
  startSubscriptionRenewalJob();
});
