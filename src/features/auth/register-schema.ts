import { z } from 'zod';

import { normalizeNigerianPhoneForSubmit } from '@/utils/phone';

/** Matches the backend name rule `/^[a-zA-Z\s\-]+$/` (letters, spaces, hyphens). */
const NAME_PATTERN = /^[a-zA-Z -]+$/;

export const registerSchema = z
  .object({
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
    email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .max(100, 'Email is too long')
      .email('Enter a valid email'),
    phone: z
      .string()
      .min(1, 'Phone number is required')
      .refine(
        (value) => normalizeNigerianPhoneForSubmit(value) !== null,
        'Enter a valid Nigerian phone number',
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[a-z]/, 'Password must include a lowercase letter')
      .regex(/[A-Z]/, 'Password must include an uppercase letter')
      .regex(/\d/, 'Password must include a number')
      .regex(/[^a-zA-Z0-9]/, 'Password must include a symbol'),
    password_confirmation: z.string().min(1, 'Confirm your password'),
    referrer_code: z
      .string()
      .trim()
      .max(100, 'Referral code is too long')
      .optional(),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Passwords do not match',
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
