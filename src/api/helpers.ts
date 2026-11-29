import { z } from 'zod';

import { parseIsoDate } from '@/utils/date';

/**
 * Zod helpers for the Kikae API (backend-findings.md — Frontend API-client rules).
 *
 * `bool` accepts `true/false`, `0/1` (int or string), and `null` — mapping
 * `0`/`"0"`/`null` to `false` and `1`/`"1"`/`true` to `true`.
 */
export const bool = z
  .union([
    z.boolean(),
    z.literal(0),
    z.literal(1),
    z.literal('0'),
    z.literal('1'),
    z.null(),
  ])
  .transform((value) => value === true || value === 1 || value === '1');

/** Money: `decimal(12,2)` columns arrive as strings, `float` columns as numbers. */
export const money = z
  .union([z.number(), z.string()])
  .transform((value) => Number(value))
  .refine((value) => Number.isFinite(value), {
    message: 'invalid money value',
  });

/** Money that also tolerates `null` (nullable decimal columns) → `0`. */
export const nullableMoney = z
  .union([z.number(), z.string(), z.null()])
  .transform((value) => (value === null ? 0 : Number(value)))
  .refine((value) => Number.isFinite(value), {
    message: 'invalid money value',
  });

/**
 * Stock units. The backend uses `-1` for makeup services ("unlimited"), `0`
 * for sold out, and positive integers otherwise; rejecting `-1` fails the
 * whole home/order payload.
 */
export const units = z.coerce
  .number()
  .int()
  .refine((value) => value >= -1, {
    message: 'units must be -1 (unlimited) or a non-negative integer',
  });

/** Ids: bigint auto-increment → number; `stores.id` / `products.store_id` → UUID string. */
export const id = z.union([z.number(), z.string()]);

/**
 * Timestamps: UTC ISO-8601 strings ending in `Z` (verified against real
 * payloads). Parsed via `parseIsoDate` so Laravel's 6-digit microsecond
 * fraction does not fail on Hermes/JSC (which reject >3 fractional digits).
 */
export const dateTime = z
  .string()
  .refine((value) => !Number.isNaN(parseIsoDate(value).getTime()), {
    message: 'invalid date-time',
  });

/**
 * Date-only `YYYY-MM-DD`. The backend uses `"1970-01-01"` to mean "unset";
 * normalize that (and `null`) to `null` so the app never sees the sentinel.
 */
export const dateOnly = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
  .transform((value) =>
    value === '1970-01-01' || value === null ? null : value,
  );
