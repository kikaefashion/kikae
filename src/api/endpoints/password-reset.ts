import { z } from 'zod';

import { request } from '../client';
import { isApiError } from '../errors';
import { id } from '../helpers';

/**
 * Password-reset endpoints (R2, UNVERIFIED-CODE — shapes derived from the
 * `auth-register.md` spec and the backend's controller envelopes, not captured
 * byte-for-byte). Only the fields the app uses are declared; Zod strips the
 * rest, so the serialized `code` / `email_verification_code` never reach state
 * or logs. Passwords are only ever sent in request bodies (never logged).
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function statusFlag(json: unknown): boolean | null {
  if (!isRecord(json)) return null;
  if (json.status === true) return true;
  if (json.status === false) return false;
  return null;
}

/**
 * `verifyCode` `data` — only the user `id` is used. The backend also serializes
 * `code` and `email_verification_code` here; they are stripped.
 */
export const VerifyResetCodeDataSchema = z.object({ id });

export type SendResetCodeResult = 'success' | 'network' | 'timeout' | 'unknown';

export type VerifyResetCodeResult =
  | { kind: 'success'; userId: string | number }
  | { kind: 'wrong-code' }
  | { kind: 'network' }
  | { kind: 'timeout' }
  | { kind: 'unknown' };

export type UpdatePasswordResult =
  'success' | 'network' | 'timeout' | 'unknown';

/**
 * `POST {apiUrl}/sendCode` `{ email }` — sends the reset code. Known and unknown
 * emails are deliberately collapsed into `success` so the caller never
 * discloses account existence beyond what the backend already leaks.
 */
export async function sendResetCode(
  email: string,
  options?: { timeoutMs?: number },
): Promise<SendResetCodeResult> {
  try {
    await request({
      base: 'api',
      path: '/sendCode',
      method: 'POST',
      timeoutMs: options?.timeoutMs,
      body: { email },
    });
    return 'success';
  } catch (error) {
    if (isApiError(error)) {
      if (error.kind === 'timeout') return 'timeout';
      if (error.kind === 'network') return 'network';
    }
    return 'unknown';
  }
}

/**
 * `POST {apiUrl}/verifyCode` `{ email, code }` — returns the user `id` from
 * `data`. A wrong code is `status: false` (HTTP 200).
 */
export async function verifyResetCode(
  email: string,
  code: string,
  options?: { timeoutMs?: number },
): Promise<VerifyResetCodeResult> {
  try {
    const json = await request({
      base: 'api',
      path: '/verifyCode',
      method: 'POST',
      timeoutMs: options?.timeoutMs,
      body: { email, code },
    });

    if (statusFlag(json) === true) {
      const data = isRecord(json) ? json.data : null;
      const parsed = VerifyResetCodeDataSchema.safeParse(data);
      if (parsed.success) return { kind: 'success', userId: parsed.data.id };
      return { kind: 'unknown' };
    }
    if (statusFlag(json) === false) return { kind: 'wrong-code' };
    return { kind: 'unknown' };
  } catch (error) {
    if (isApiError(error)) {
      if (error.kind === 'timeout') return { kind: 'timeout' };
      if (error.kind === 'network') return { kind: 'network' };
    }
    return { kind: 'unknown' };
  }
}

/**
 * `POST {apiUrl}/updatePassword` `{ id, password, confirmed }` — resets the
 * password. The backend does not re-check the code here (see `backlog.md`).
 */
export async function updatePassword(
  userId: string | number,
  password: string,
  confirmed: string,
  options?: { timeoutMs?: number },
): Promise<UpdatePasswordResult> {
  try {
    const json = await request({
      base: 'api',
      path: '/updatePassword',
      method: 'POST',
      timeoutMs: options?.timeoutMs,
      body: { id: userId, password, confirmed },
    });
    return statusFlag(json) === true ? 'success' : 'unknown';
  } catch (error) {
    if (isApiError(error)) {
      if (error.kind === 'timeout') return 'timeout';
      if (error.kind === 'network') return 'network';
    }
    return 'unknown';
  }
}
