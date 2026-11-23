import { request } from '../client';
import { isApiError } from '../errors';

function statusFlag(json: unknown): boolean | null {
  if (typeof json === 'object' && json !== null) {
    const status = (json as { status?: unknown }).status;
    if (status === true) return true;
    if (status === false) return false;
  }
  return null;
}

export type SendCodeResult = 'success' | 'network' | 'unknown';

/**
 * `POST {apiUrl}/send-verification-code` `{ email }` — (re)sends the 6-digit
 * code. UNVERIFIED-CODE: success is HTTP 200 `{ status: true, message, data: null }`;
 * an unknown email is HTTP 200 `{ status: false, message: "This email is not registered.", data: null }`.
 */
export async function sendVerificationCode(
  email: string,
): Promise<SendCodeResult> {
  try {
    const json = await request({
      base: 'api',
      path: '/send-verification-code',
      method: 'POST',
      body: { email },
    });
    return statusFlag(json) === true ? 'success' : 'unknown';
  } catch (error) {
    if (
      isApiError(error) &&
      (error.kind === 'network' || error.kind === 'timeout')
    ) {
      return 'network';
    }
    return 'unknown';
  }
}

export type ConfirmCodeResult =
  | { kind: 'success' }
  | { kind: 'wrong-code' }
  | { kind: 'network' }
  | { kind: 'unknown' };

/**
 * `POST {apiUrl}/confirm-verification-code` `{ email, code }`. UNVERIFIED-CODE:
 * success is HTTP 200 `{ status: true, message: "Email verified successfully.", data: null }`;
 * a wrong code is HTTP 200 `{ status: false, message: "Invalid verification code.", data: null }`.
 */
export async function confirmVerificationCode(
  email: string,
  code: string,
): Promise<ConfirmCodeResult> {
  try {
    const json = await request({
      base: 'api',
      path: '/confirm-verification-code',
      method: 'POST',
      body: { email, code },
    });
    if (statusFlag(json) === true) return { kind: 'success' };
    if (statusFlag(json) === false) return { kind: 'wrong-code' };
    return { kind: 'unknown' };
  } catch (error) {
    if (
      isApiError(error) &&
      (error.kind === 'network' || error.kind === 'timeout')
    ) {
      return { kind: 'network' };
    }
    return { kind: 'unknown' };
  }
}
