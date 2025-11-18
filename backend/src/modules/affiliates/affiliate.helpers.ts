export function computeCommission(amountCents: number, rate: number) {
  if (amountCents <= 0 || rate <= 0) return 0;
  return Math.round((amountCents / 100) * rate * 100) / 100;
}
