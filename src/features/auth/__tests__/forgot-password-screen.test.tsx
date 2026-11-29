import type { ReactNode } from 'react';

import { http, HttpResponse } from 'msw';

import { fireEvent, render, screen, waitFor } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  sendResetCodeNetworkError,
  sendResetCodeNotRegistered,
  sendResetCodeSuccess,
} from '@/test-utils/msw/handlers';

import { sendResetCode } from '@/api/endpoints/password-reset';

import { ForgotPasswordScreen } from '../forgot-password-screen';
import {
  clearPendingResetEmail,
  getPendingResetEmail,
} from '../verification-flow';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/api/endpoints/password-reset', () => {
  const actual = jest.requireActual('@/api/endpoints/password-reset');
  return { ...actual, sendResetCode: jest.fn(actual.sendResetCode) };
});

const mockSendResetCode = sendResetCode as jest.MockedFunction<
  typeof sendResetCode
>;

describe('ForgotPasswordScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearPendingResetEmail();
  });

  it('shows the heading, email field and submit button', async () => {
    await render(<ForgotPasswordScreen />);

    expect(screen.getByText('Forgot password')).toBeOnTheScreen();
    expect(screen.getByLabelText('Email')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Send code' })).toBeOnTheScreen();
  });

  it('shows an inline error and makes no request on empty submit', async () => {
    let called = false;
    server.use(
      http.post(`${API_URL}/sendCode`, () => {
        called = true;
        return HttpResponse.json({ status: true, message: 'ok', data: null });
      }),
    );

    await render(<ForgotPasswordScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));

    expect(await screen.findByText('Email is required')).toBeOnTheScreen();
    expect(called).toBe(false);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('navigates to reset-password with the email in memory on success', async () => {
    server.use(sendResetCodeSuccess);

    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ada@example.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/reset-password'),
    );
    expect(getPendingResetEmail()).toBe('ada@example.com');
  });

  it('treats an unknown email identically (no enumeration)', async () => {
    server.use(sendResetCodeNotRegistered);

    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ada@example.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/reset-password'),
    );
    expect(getPendingResetEmail()).toBe('ada@example.com');
  });

  it('shows the offline banner and stays put on a network failure', async () => {
    server.use(sendResetCodeNetworkError);

    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ada@example.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));

    expect(
      await screen.findByText("You're offline — check your connection"),
    ).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('shows the timeout banner, not offline, on a server timeout', async () => {
    mockSendResetCode.mockResolvedValueOnce('timeout');

    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ada@example.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));

    expect(
      await screen.findByText(
        'The server took too long to respond. Please try again.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText("You're offline — check your connection"),
    ).not.toBeOnTheScreen();
  });
});
