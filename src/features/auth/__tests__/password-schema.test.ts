import { passwordField } from '../password-schema';
import { resetPasswordSchema } from '../reset-schema';

describe('passwordField (shared register + reset rule)', () => {
  it('accepts a strong password', () => {
    expect(passwordField.safeParse('Password1!').success).toBe(true);
  });

  it('rejects a password under 8 characters', () => {
    expect(passwordField.safeParse('Pass1!').success).toBe(false);
  });

  it('requires a lowercase letter', () => {
    expect(passwordField.safeParse('PASSWORD1!').success).toBe(false);
  });

  it('requires an uppercase letter', () => {
    expect(passwordField.safeParse('password1!').success).toBe(false);
  });

  it('requires a number', () => {
    expect(passwordField.safeParse('Password!').success).toBe(false);
  });

  it('requires a symbol', () => {
    expect(passwordField.safeParse('Password1').success).toBe(false);
  });
});

describe('resetPasswordSchema', () => {
  it('accepts matching passwords', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'Password1!',
        confirmed: 'Password1!',
      }).success,
    ).toBe(true);
  });

  it('rejects mismatched passwords', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'Password1!',
      confirmed: 'Different1!',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['confirmed']);
    }
  });
});
