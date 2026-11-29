import { z } from 'zod';

/**
 * Shared password-strength rule (register + reset): min 8 with uppercase,
 * lowercase, number and symbol.
 */
export const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/\d/, 'Password must include a number')
  .regex(/[^a-zA-Z0-9]/, 'Password must include a symbol');
