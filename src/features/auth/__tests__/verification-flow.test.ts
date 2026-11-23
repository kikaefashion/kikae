import {
  clearPendingLoginEmail,
  clearPendingVerificationEmail,
  getPendingLoginEmail,
  getPendingVerificationEmail,
  setPendingLoginEmail,
  setPendingVerificationEmail,
} from '../verification-flow';

describe('verification flow store', () => {
  beforeEach(() => {
    clearPendingVerificationEmail();
    clearPendingLoginEmail();
  });

  it('holds and clears the verification email in memory', () => {
    expect(getPendingVerificationEmail()).toBeNull();

    setPendingVerificationEmail('ada@example.com');
    expect(getPendingVerificationEmail()).toBe('ada@example.com');

    clearPendingVerificationEmail();
    expect(getPendingVerificationEmail()).toBeNull();
  });

  it('holds and clears the login email in memory', () => {
    expect(getPendingLoginEmail()).toBeNull();

    setPendingLoginEmail('ada@example.com');
    expect(getPendingLoginEmail()).toBe('ada@example.com');

    clearPendingLoginEmail();
    expect(getPendingLoginEmail()).toBeNull();
  });
});
