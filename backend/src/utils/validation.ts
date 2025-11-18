import { ZodSchema } from 'zod';
import { AppError } from './errors.js';

export function validate<T>(schema: ZodSchema<T>, payload: unknown): T {
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new AppError('Validation failed', 422, result.error.flatten());
  }
  return result.data;
}
