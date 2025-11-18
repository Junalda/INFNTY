import { BOOKING_CONSTANTS } from '../../utils/constants.js';

export function calculateDurationMinutes(start: Date, end: Date) {
  return (end.getTime() - start.getTime()) / 60000;
}

export function validateBookingWindow(start: Date, end: Date) {
  if (end <= start) {
    throw new Error('End must be after start');
  }
  const minutes = calculateDurationMinutes(start, end);
  if (minutes < BOOKING_CONSTANTS.minMinutes) {
    throw new Error('Booking shorter than minimum window');
  }
  if (minutes > BOOKING_CONSTANTS.maxMinutes) {
    throw new Error('Booking longer than maximum window');
  }
  return minutes;
}

export function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart < bEnd && aEnd > bStart;
}

export function isRefundEligible(start: Date, now = new Date()) {
  const diffHours = (start.getTime() - now.getTime()) / 3600000;
  return diffHours >= BOOKING_CONSTANTS.refundWindowHours;
}

export function requiredHoursFromMinutes(minutes: number) {
  return Math.round((minutes / 60) * 100) / 100;
}

function minutesSinceMidnight(date: Date) {
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

export function ensureWithinOpeningHours(
  hours: Array<{ dayOfWeek: number; openMinutes: number; closeMinutes: number }>,
  start: Date,
  end: Date
) {
  const window = hours.find((entry) => entry.dayOfWeek === start.getUTCDay());
  if (!window) {
    throw new Error('Room closed for selected day');
  }
  const startMinutes = minutesSinceMidnight(start);
  const endMinutes = minutesSinceMidnight(end);
  if (startMinutes < window.openMinutes || endMinutes > window.closeMinutes) {
    throw new Error('Booking outside opening hours');
  }
}
