import { Prisma } from '@prisma/client';
import { prisma } from '../prisma/client.js';
import { AppError } from './errors.js';
import { CREDIT_RULES } from './constants.js';
import { env } from '../config/env.js';

const Decimal = Prisma.Decimal;

type CreditInput = {
  userId: string;
  hours: number;
  source: 'monthly' | 'topup' | 'rollover' | 'credit';
  reason: string;
  expiresAt?: Date | null;
  metadata?: Record<string, unknown>;
  bookingId?: string;
  adminId?: string;
};

export async function addHoursToBalance(input: CreditInput) {
  const hoursDecimal = new Decimal(input.hours);
  const balance = await prisma.hourBalance.create({
    data: {
      userId: input.userId,
      hoursAvailable: hoursDecimal,
      source: input.source,
      expiresAt: input.expiresAt ?? null,
      metadata: input.metadata ?? null
    }
  });

  await prisma.creditLedger.create({
    data: {
      userId: input.userId,
      bookingId: input.bookingId,
      adminId: input.adminId,
      delta: hoursDecimal,
      source: input.source,
      reason: input.reason
    }
  });

  return balance;
}

export async function getRemainingHours(userId: string) {
  const balances = await prisma.hourBalance.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' }
  });
  const now = new Date();
  return balances.reduce((sum, entry) => {
    if (entry.expiresAt && entry.expiresAt < now) {
      return sum;
    }
    return sum + Number(entry.hoursAvailable);
  }, 0);
}

export async function deductHoursFromBalance(input: CreditInput & { hours: number }) {
  let remaining = new Decimal(input.hours);
  if (remaining.lte(0)) {
    throw new AppError('Hours to deduct must be positive', 400);
  }

  const balances = await prisma.hourBalance.findMany({
    where: { userId: input.userId },
    orderBy: [
      { expiresAt: 'asc' },
      { createdAt: 'asc' }
    ]
  });

  const now = new Date();
  for (const balance of balances) {
    if (balance.expiresAt && balance.expiresAt < now) {
      continue;
    }
    if (remaining.lte(0)) break;
    const available = balance.hoursAvailable;
    if (available.gte(remaining)) {
      await prisma.hourBalance.update({
        where: { id: balance.id },
        data: { hoursAvailable: available.minus(remaining) }
      });
      remaining = new Decimal(0);
      break;
    }
    await prisma.hourBalance.update({
      where: { id: balance.id },
      data: { hoursAvailable: new Decimal(0) }
    });
    remaining = remaining.minus(available);
  }

  if (remaining.gt(0)) {
    if (!(env.allowNegativeBalance || CREDIT_RULES.allowNegativeBalance)) {
      throw new AppError('Insufficient hour balance', 409);
    }
    const limit = Math.abs(CREDIT_RULES.negativeHoursLimit);
    if (remaining.gt(limit)) {
      throw new AppError('Negative balance limit exceeded', 409);
    }
    const deficit = remaining.times(-1);
    await prisma.hourBalance.create({
      data: {
        userId: input.userId,
        hoursAvailable: deficit,
        source: 'credit',
        metadata: { negative: true }
      }
    });
    remaining = new Decimal(0);
  }

  await prisma.creditLedger.create({
    data: {
      userId: input.userId,
      bookingId: input.bookingId,
      adminId: input.adminId,
      delta: new Decimal(input.hours).times(-1),
      source: input.source,
      reason: input.reason
    }
  });
}
