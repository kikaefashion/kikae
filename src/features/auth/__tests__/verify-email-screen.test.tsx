import type { ReactNode } from 'react';

import { http, HttpResponse } from 'msw';

import { act, fireEvent, render, screen, waitFor } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  confirmVerificationCodeNetworkError,
  confirmVerificationCodeWrong,
} from '@/test-utils/msw/handlers';

import { sendVerificationCode } from '@/api/endpoints/verification';
import { VerifyEmailScreen } from '../verify-email-screen';
import {
  clearPendingLoginEmail,
  clearPendingVerificationEmail,
  getPendingLoginEmail,
  setPendingVerificationEmail,
} from '../verification-flow';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/api/endpoints/verification', () => {
  const actual = jest.requireActual('@/api/endpoints/verification');
  return { ...actual, sendVerificationCode: jest.fn() };
});

const mockSendCode = sendVerificationCode as jest.MockedFunction<
  typeof sendVerificationCode
>;

describe('VerifyEmailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPendingVerificationEmail('ada@example.com');
  });

  afterEach(() => {
    jest.useRealTimers();
    clearPendingVerificationEmail();
    clearPendingLoginEmail();
  });

  it('shows the email and an otp input', async () => {
    await render(<VerifyEmailScreen />);

    expect(
      screen.getByText(/Enter the 6-digit code we sent to/),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Verification code')).toBeOnTheScreen();
  });

  it('redirects to login when there is no pending email', async () => {
    clearPendingVerificationEmail();

    await render(<VerifyEmailScreen />);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
  });

  it('verifies and navigates to login with the email pre-filled', async () => {
    server.use(
      http.post(`${API_URL}/confirm-verification-code`, () =>
        HttpResponse.json({
          status: true,
          message: 'Email verified successfully.',
          data: null,
        }),
      ),
    );

    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '123456',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
    expect(getPendingLoginEmail()).toBe('ada@example.com');
  });

  it('shows a generic message on a wrong code', async () => {
    server.use(confirmVerificationCodeWrong);

    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '000000',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));

    expect(
      await screen.findByText("That code isn't right. Check and try again."),
    ).toBeOnTheScreen();
  });

  it('asks for the full code before submitting', async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '12',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));

    expect(
      await screen.findByText('Enter the 6-digit code.'),
    ).toBeOnTheScreen();
  });

  it('shows the offline banner on a network failure', async () => {
    server.use(confirmVerificationCodeNetworkError);

    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Verification code'),
      '123456',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));

    expect(
      await screen.findByText("You're offline — check your connection"),
    ).toBeOnTheScreen();
  });

  it('disables resend and shows a 60s cooldown after a successful resend', async () => {
    mockSendCode.mockResolvedValue('success');

    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Resend' }));

    await waitFor(() =>
      expect(screen.getByText('Resend in 60s')).toBeOnTheScreen(),
    );
    expect(
      screen.getByRole('button', { name: 'Resend in 60s' }),
    ).toBeDisabled();
  });

  it('counts the resend cooldown down', async () => {
    jest.useFakeTimers();
    mockSendCode.mockResolvedValue('success');

    await render(<VerifyEmailScreen />);

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Resend' }));
    });

    expect(screen.getByText('Resend in 60s')).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText('Resend in 59s')).toBeOnTheScreen();
  });
});
