import {
  clearPendingLoginBanner,
  clearPendingLoginEmail,
  clearPendingResetEmail,
  clearPendingVerificationEmail,
  getPendingLoginBanner,
  getPendingLoginEmail,
  getPendingResetEmail,
  getPendingVerificationEmail,
  setPendingLoginBanner,
  setPendingLoginEmail,
  setPendingResetEmail,
  setPendingVerificationEmail,
} from '../verification-flow';

describe('verification flow store', () => {
  beforeEach(() => {
    clearPendingVerificationEmail();
    clearPendingLoginEmail();
    clearPendingResetEmail();
    clearPendingLoginBanner();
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

  it('holds and clears the reset email in memory', () => {
    expect(getPendingResetEmail()).toBeNull();

    setPendingResetEmail('ada@example.com');
    expect(getPendingResetEmail()).toBe('ada@example.com');

    clearPendingResetEmail();
    expect(getPendingResetEmail()).toBeNull();
  });

  it('holds and clears the login banner in memory', () => {
    expect(getPendingLoginBanner()).toBeNull();

    setPendingLoginBanner('Password updated. Log in with your new password.');
    expect(getPendingLoginBanner()).toBe(
      'Password updated. Log in with your new password.',
    );

    clearPendingLoginBanner();
    expect(getPendingLoginBanner()).toBeNull();
  });
});
