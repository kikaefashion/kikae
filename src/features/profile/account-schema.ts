import { z } from 'zod';

import { passwordField } from '@/features/auth/password-schema';
import { normalizeNigerianPhone } from '@/utils/phone';

/** Matches the backend name rule `/^[a-zA-Z\s\-]+$/` (letters, spaces, hyphens). */
const NAME_PATTERN = /^[a-zA-Z -]+$/;
const DOB_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const accountSchema = z.object({
  fname: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long')
    .regex(NAME_PATTERN, 'First name can only contain letters'),
  lname: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long')
    .regex(NAME_PATTERN, 'Last name can only contain letters'),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .refine((value) => normalizeNigerianPhone(value) !== null, {
      message: 'Enter a valid Nigerian phone number',
    }),
  dob: z
    .string()
    .trim()
    .refine((value) => value === '' || DOB_PATTERN.test(value), {
      message: 'Enter a valid date (YYYY-MM-DD)',
    }),
});

export type AccountFormValues = z.infer<typeof accountSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordField,
    confirmNewPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.newPassword === values.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Passwords do not match',
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
