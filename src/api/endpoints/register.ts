import { z } from 'zod';

import { request } from '../client';
import { isApiError } from '../errors';

/**
 * `POST {authUrl}/register` (UNVERIFIED-CODE — derived from
 * `RegisteredUserController::store`). Success is HTTP 200 `{ message, user }`
 * with no token. The serialized `user` carries private fields (`code`, `my_code`,
 * `email_verification_code`, `referrer_*`), so only `message` is declared and
 * Zod strips the rest — those fields never reach state or logs.
 */
export const RegisterResponseSchema = z.object({
  message: z.string(),
});

export interface RegisterInput {
  fname: string;
  lname: string;
  email: string;
  /** Already normalized to the backend's stored `234,XXXXXXXXXX` format. */
  phone: string;
  password: string;
  password_confirmation: string;
  referrer_code: string;
}

export type RegisterResult =
  | { kind: 'success' }
  | { kind: 'email-exists' }
  | { kind: 'network' }
  | { kind: 'timeout' }
  | { kind: 'unknown' };

export async function register(
  input: RegisterInput,
  options?: { timeoutMs?: number },
): Promise<RegisterResult> {
  try {
    const json = await request({
      base: 'auth',
      path: '/register',
      method: 'POST',
      timeoutMs: options?.timeoutMs,
      body: {
        email: input.email,
        lname: input.lname,
        password: input.password,
        password_confirmation: input.password_confirmation,
        fname: input.fname,
        phone: input.phone,
        address: '',
        referrer_code: input.referrer_code,
      },
    });

    return RegisterResponseSchema.safeParse(json).success
      ? { kind: 'success' }
      : { kind: 'unknown' };
  } catch (error) {
    if (isApiError(error)) {
      if (error.kind === 'timeout') {
        return { kind: 'timeout' };
      }
      if (error.kind === 'network') {
        return { kind: 'network' };
      }
      // Laravel 422: the only expected server-side validation failure is the
      // duplicate-email unique rule (client zod catches everything else first).
      const emailErrors = error.fieldErrors?.email ?? [];
      if (
        error.kind === 'validation' &&
        emailErrors.some((message) => /taken/i.test(message))
      ) {
        return { kind: 'email-exists' };
      }
    }
    return { kind: 'unknown' };
  }
}
