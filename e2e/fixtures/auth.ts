import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

/**
 * Auth fixtures for the register / verify-email e2e flow. Kept separate from
 * `index.ts` so the auth mocks don't depend on the larger (still-evolving)
 * catalog/order fixtures.
 */

const FIXTURES_DIR = join(process.cwd(), 'e2e', 'fixtures');

const RegisterSuccessSchema = z.object({
  message: z.string(),
});

const VerificationEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.null(),
});

function load<T>(filename: string, schema: z.ZodType<T>): T {
  const raw = readFileSync(join(FIXTURES_DIR, filename), 'utf8');
  return schema.parse(JSON.parse(raw));
}

export const registerSuccess = load(
  'register-success.json',
  RegisterSuccessSchema,
);
export const sendVerificationCodeSuccess = load(
  'send-verification-code.json',
  VerificationEnvelopeSchema,
);
export const confirmVerificationCodeSuccess = load(
  'confirm-verification-code.json',
  VerificationEnvelopeSchema,
);

const ResetVerifyEnvelopeSchema = z.object({
  status: z.boolean(),
  message: z.string(),
  data: z.object({ id: z.union([z.number().int(), z.string()]) }),
});

export const sendCodeSuccess = load(
  'send-code.json',
  VerificationEnvelopeSchema,
);
export const verifyCodeSuccess = load(
  'verify-code.json',
  ResetVerifyEnvelopeSchema,
);
export const updatePasswordSuccess = load(
  'update-password.json',
  VerificationEnvelopeSchema,
);
