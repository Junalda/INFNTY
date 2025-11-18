import { addMonths } from '../../utils/dates.js';

export function nextPeriodWindow(reference = new Date()) {
  const start = new Date(reference);
  const end = addMonths(start, 1);
  return { start, end };
}

export function planAllowsUnlimited(hoursPerMonth: number | null) {
  return hoursPerMonth === null;
}

export function shouldRollover(hoursRemaining: number, cap?: number | null) {
  if (!cap) return hoursRemaining;
  return Math.min(hoursRemaining, cap);
}

export function determineChangeType(currentPlanId: string, nextPlanId: string) {
  return currentPlanId === nextPlanId ? 'renewal' : 'plan_change';
}
