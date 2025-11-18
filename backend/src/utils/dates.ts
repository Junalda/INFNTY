export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  const month = d.getUTCMonth();
  d.setUTCMonth(month + months);
  return d;
}

export function differenceInHours(start: Date, end: Date) {
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
}

export function formatDateKey(date: Date) {
  return date.toISOString().split('T')[0];
}
