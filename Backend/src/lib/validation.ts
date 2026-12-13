import { z } from 'zod';

export const idParam = z.coerce.number().int().positive();
export const moneyPaise = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export function parsePositiveInt(value: unknown, fallback: number, max: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}
