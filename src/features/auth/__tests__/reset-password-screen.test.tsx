import type { ReactNode } from 'react';

import { fireEvent, render, screen, waitFor } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import {
  updatePasswordSuccess,
  verifyResetCodeNetworkError,
  verifyResetCodeSuccess,
  verifyResetCodeWrong,
} from '@/test-utils/msw/handlers';

import {
  sendResetCode,
  updatePassword,
  verifyResetCode,
} from '@/api/endpoints/password-reset';
import { hasSession } from '@/session/session-store';

import { ResetPasswordScreen } from '../reset-password-screen';
import {
  clearPendingLoginBanner,
  clearPendingLoginEmail,
  clearPendingResetEmail,
  getPendingLoginBanner,
  getPendingLoginEmail,
  setPendingResetEmail,
} from '../verification-flow';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/api/endpoints/password-reset', () => {
  const actual = jest.requireActual('@/api/endpoints/password-reset');
  return {
    ...actual,
    sendResetCode: jest.fn(actual.sendResetCode),
    verifyResetCode: jest.fn(actual.verifyResetCode),
    updatePassword: jest.fn(actual.updatePassword),
  };
});

const mockSendResetCode = sendResetCode as jest.MockedFunction<
  typeof sendResetCode
>;
const mockVerifyResetCode = verifyResetCode as jest.MockedFunction<
  typeof verifyResetCode
>;
const mockUpdatePassword = updatePassword as jest.MockedFunction<
  typeof updatePassword
>;

async function fillCodeAndVerify() {
  await fireEvent.changeText(
    screen.getByLabelText('Verification code'),
    '123456',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Verify code' }));
  await screen.findByLabelText('New password');
}

async function fillPasswords() {
  await fireEvent.changeText(
    screen.getByLabelText('New password'),
    'NewPassword1!',
  );
  await fireEvent.changeText(
    screen.getByLabelText('Confirm password'),
    'NewPassword1!',
  );
}

describe('ResetPasswordScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPendingResetEmail('ada@example.com');
  });

  afterEach(() => {
    clearPendingResetEmail();
    clearPendingLoginEmail();
    clearPendingLoginBanner();
  });

  it('shows the verify step with heading, code message, otp and verify button', async () => {
    await render(<ResetPasswordScreen />);

    expect(
      screen.getByRole('header', { name: 'Reset password' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Enter the 6-digit code we sent to ada@example.com'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Verification code')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Verify code' }),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('New password')).not.toBeOnTheScreen();
    expect(screen.queryByLabelText('Confirm password')).not.toBeOnTheScreen();
  });

  it('redirects to login when there is no pending email', async () => {
    clearPendingResetEmail();

    await render(<ResetPasswordScreen />);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
  });

  it('asks for the full code before verifying', async () => {
    await render(<ResetPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '12',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify code' }));

    expect(
      await screen.findByText('Enter the 6-digit code.'),
    ).toBeOnTheScreen();
    expect(mockVerifyResetCode).not.toHaveBeenCalled();
    expect(mockUpdatePassword).not.toHaveBeenCalled();
  });

  it('shows a generic message on a wrong code', async () => {
    server.use(verifyResetCodeWrong);

    await render(<ResetPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '000000',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify code' }));

    expect(
      await screen.findByText("That code isn't right. Check and try again."),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Verify code' }),
    ).toBeOnTheScreen();
    expect(mockUpdatePassword).not.toHaveBeenCalled();
  });

  it('moves to the new-password step after the code is verified', async () => {
    server.use(verifyResetCodeSuccess);

    await render(<ResetPasswordScreen />);
    await fillCodeAndVerify();

    expect(
      await screen.findByRole('header', { name: 'Create new password' }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('New password')).toBeOnTheScreen();
    expect(screen.getByLabelText('Confirm password')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Reset password' }),
    ).toBeOnTheScreen();
  });

  it('rejects mismatched passwords without calling the API', async () => {
    server.use(verifyResetCodeSuccess);

    await render(<ResetPasswordScreen />);
    await fillCodeAndVerify();
    await fireEvent.changeText(
      screen.getByLabelText('New password'),
      'NewPassword1!',
    );
    await fireEvent.changeText(
      screen.getByLabelText('Confirm password'),
      'Different1!',
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Reset password' }),
    );

    expect(await screen.findByText('Passwords do not match')).toBeOnTheScreen();
    expect(mockUpdatePassword).not.toHaveBeenCalled();
  });

  it('verifies, updates and routes to login with the banner and no session', async () => {
    server.use(verifyResetCodeSuccess, updatePasswordSuccess);

    await render(<ResetPasswordScreen />);
    await fillCodeAndVerify();
    await fillPasswords();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Reset password' }),
    );

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
    expect(getPendingLoginEmail()).toBe('ada@example.com');
    expect(getPendingLoginBanner()).toBe(
      'Password updated. Log in with your new password.',
    );
    expect(hasSession()).toBe(false);
  });

  it('shows the offline banner on a network failure', async () => {
    server.use(verifyResetCodeNetworkError);

    await render(<ResetPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '123456',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify code' }));

    expect(
      await screen.findByText("You're offline — check your connection"),
    ).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('disables resend and shows a 60s cooldown after a successful resend', async () => {
    mockSendResetCode.mockResolvedValue('success');

    await render(<ResetPasswordScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Resend' }));

    await waitFor(() =>
      expect(screen.getByText('Resend in 60s')).toBeOnTheScreen(),
    );
    expect(
      screen.getByRole('button', { name: 'Resend in 60s' }),
    ).toBeDisabled();
  });
});
