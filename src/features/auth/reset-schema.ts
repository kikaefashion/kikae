import { z } from 'zod';

import { passwordField } from './password-schema';

/**
 * Reset-password form. The 6-digit code is held separately (like the verify
 * screen) and validated on submit; these are the two password fields.
 */
export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmed: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirmed, {
    path: ['confirmed'],
    message: 'Passwords do not match',
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
