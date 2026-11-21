import { request } from '@/api/client';
import { isApiError } from '@/api/errors';

/**
 * `GET /payments/verify/{reference}` outcome. Success is decided ONLY by the
 * verify response body (`success === true`) — a callback URL never proves
 * success. Any unrecognised shape is "pending" (never success) so Slice C2
 * launch recovery can retry it.
 */
export type VerifyOutcome =
  | { kind: 'success' }
  | { kind: 'already-processed' }
  | { kind: 'failed'; reason: 'failed' | 'amount-mismatch' }
  | { kind: 'not-found' }
  | { kind: 'pending'; reason: 'server-error' | 'network' | 'unknown-shape' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Pure contract parser (unit-tested directly). */
export function parseVerifyOutcome(
  status: number,
  json: unknown,
): VerifyOutcome {
  if (isRecord(json) && json.success === true) {
    // "already processed" is ambiguous (the backend also sets `processed=1` on
    // "Payment failed"), so it is its own outcome — never first-time success.
    return json.message === 'Payment already processed'
      ? { kind: 'already-processed' }
      : { kind: 'success' };
  }
  if (status === 404) return { kind: 'not-found' };
  if (status === 400) return { kind: 'failed', reason: 'amount-mismatch' };
  if (status >= 500) return { kind: 'pending', reason: 'server-error' };
  if (
    isRecord(json) &&
    json.success === false &&
    json.message === 'Payment failed'
  ) {
    return { kind: 'failed', reason: 'failed' };
  }
  return { kind: 'pending', reason: 'unknown-shape' };
}

/** Verifies a reference. The reference is a bearer secret and is never logged. */
export async function fetchVerifyOutcome(
  reference: string,
): Promise<VerifyOutcome> {
  try {
    const json = await request({
      base: 'api',
      path: `/payments/verify/${reference}`,
      method: 'GET',
      auth: true,
    });
    return parseVerifyOutcome(200, json);
  } catch (error) {
    if (isApiError(error)) {
      if (error.kind === 'network' || error.kind === 'timeout') {
        return { kind: 'pending', reason: 'network' };
      }
      if (error.status !== undefined) {
        return parseVerifyOutcome(error.status, error.body);
      }
      return { kind: 'pending', reason: 'unknown-shape' };
    }
    return { kind: 'pending', reason: 'unknown-shape' };
  }
}
