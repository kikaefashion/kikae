import type { ReactNode } from 'react';

import { fireEvent, render, screen, waitFor } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import {
  getCurrentUserNetworkError,
  getCurrentUserSuccess,
  loginInvalid,
  loginNetworkError,
  loginSuccess,
  loginUnverified,
} from '@/test-utils/msw/handlers';

import {
  persistSession,
  setGuest,
  setSessionUserId,
} from '@/session/session-store';

import { hasSeenOnboarding } from '@/features/onboarding/onboarding-store';

import { login } from '@/api/endpoints/login';

import { LoginScreen } from '../login-screen';
import {
  clearPendingLoginBanner,
  clearPendingLoginEmail,
  clearPendingVerificationEmail,
  getPendingVerificationEmail,
  setPendingLoginBanner,
  setPendingLoginEmail,
} from '../verification-flow';

const mockReplace = jest.fn();
const mockUseLocalSearchParams = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useLocalSearchParams: () => mockUseLocalSearchParams(),
  router: { replace: (href: unknown) => mockReplace(href) },
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/session/session-store', () => ({
  persistSession: jest.fn().mockResolvedValue(undefined),
  setGuest: jest.fn(),
  setSessionUserId: jest.fn(),
}));

jest.mock('@/features/onboarding/onboarding-store', () => ({
  hasSeenOnboarding: jest.fn(),
}));

jest.mock('@/api/endpoints/login', () => {
  const actual = jest.requireActual('@/api/endpoints/login');
  return { ...actual, login: jest.fn(actual.login) };
});

const mockPersistSession = persistSession as jest.MockedFunction<
  typeof persistSession
>;
const mockSetGuest = setGuest as jest.MockedFunction<typeof setGuest>;
const mockSetSessionUserId = setSessionUserId as jest.MockedFunction<
  typeof setSessionUserId
>;
const mockLogin = login as jest.MockedFunction<typeof login>;
const mockHasSeenOnboarding = hasSeenOnboarding as jest.MockedFunction<
  typeof hasSeenOnboarding
>;

async function fillAndSubmit(email: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
}

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasSeenOnboarding.mockReturnValue(true);
    mockUseLocalSearchParams.mockReturnValue({});
    clearPendingVerificationEmail();
    clearPendingLoginEmail();
    clearPendingLoginBanner();
  });

  it('shows inline errors and makes no request on empty submit', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Email is required')).toBeOnTheScreen();
    expect(screen.getByText('Password is required')).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPersistSession).not.toHaveBeenCalled();
  });

  it('does not auto-focus the email field on native', async () => {
    await render(<LoginScreen />);
    expect(screen.getByLabelText('Email').props.autoFocus).toBe(false);
  });

  it('stores the token, loads the user and navigates to redirectTo', async () => {
    server.use(loginSuccess);
    mockUseLocalSearchParams.mockReturnValue({ redirectTo: '/cart' });

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');

    await waitFor(() =>
      expect(mockPersistSession).toHaveBeenCalledWith({
        token: 'token-1',
        userId: null,
      }),
    );
    await waitFor(() => expect(mockSetSessionUserId).toHaveBeenCalledWith(1));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/cart'));
  });

  it('routes to onboarding after the first login when unseen', async () => {
    mockHasSeenOnboarding.mockReturnValue(false);
    server.use(loginSuccess);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/onboarding'),
    );
  });

  it('shows the generic inline error on wrong password', async () => {
    server.use(loginInvalid);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'wrong');

    expect(
      await screen.findByText('Incorrect email or password'),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText('The credentials you provided could not be verified.'),
    ).not.toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPersistSession).not.toHaveBeenCalled();
  });

  it('routes to verify-email with the email held in memory for an unverified account', async () => {
    server.use(loginUnverified);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/verify-email'),
    );
    expect(getPendingVerificationEmail()).toBe('ada@example.com');
    expect(mockPersistSession).not.toHaveBeenCalled();
  });

  it('shows the offline banner and preserves typed values on network failure', async () => {
    server.use(loginNetworkError);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');

    expect(
      await screen.findByText("You're offline — check your connection"),
    ).toBeOnTheScreen();
    expect(screen.getByDisplayValue('ada@example.com')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('password')).toBeOnTheScreen();
  });

  it('shows the timeout banner, not offline, on a server timeout', async () => {
    mockLogin.mockResolvedValueOnce({ kind: 'timeout' });

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');

    expect(
      await screen.findByText(
        'The server took too long to respond. Please try again.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText("You're offline — check your connection"),
    ).not.toBeOnTheScreen();
  });

  it('retries the login from the offline banner', async () => {
    server.use(loginNetworkError);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');
    expect(
      await screen.findByText("You're offline — check your connection"),
    ).toBeOnTheScreen();

    server.use(loginSuccess);
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() =>
      expect(mockPersistSession).toHaveBeenCalledWith({
        token: 'token-1',
        userId: null,
      }),
    );
  });

  it('keeps the token and shows a retry banner when currentUser fails', async () => {
    server.use(loginSuccess, getCurrentUserNetworkError);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');

    await waitFor(() => expect(mockPersistSession).toHaveBeenCalled());
    expect(
      await screen.findByText("Couldn't load your profile."),
    ).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('retries loading the user from the banner', async () => {
    server.use(loginSuccess, getCurrentUserNetworkError);

    await render(<LoginScreen />);
    await fillAndSubmit('ada@example.com', 'password');
    expect(
      await screen.findByText("Couldn't load your profile."),
    ).toBeOnTheScreen();

    server.use(getCurrentUserSuccess);
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(mockSetSessionUserId).toHaveBeenCalledWith(1));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });

  it('continues as guest by setting the flag and navigating home', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Continue as guest' }),
    );

    expect(mockSetGuest).toHaveBeenCalledWith(true);
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('announces the password toggle state', async () => {
    await render(<LoginScreen />);

    const show = screen.getByRole('button', { name: 'Show password' });
    expect(show).toBeOnTheScreen();
    await fireEvent.press(show);

    expect(
      screen.getByRole('button', { name: 'Hide password' }),
    ).toBeOnTheScreen();
  });

  it('links to the register screen', async () => {
    await render(<LoginScreen />);

    expect(
      screen.getByRole('link', { name: 'New here? Create account' }),
    ).toBeOnTheScreen();
  });

  it('links to the forgot-password screen', async () => {
    await render(<LoginScreen />);

    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toBeOnTheScreen();
  });

  it('shows the password-updated banner when arriving from reset', async () => {
    setPendingLoginBanner('Password updated. Log in with your new password.');

    await render(<LoginScreen />);

    expect(
      screen.getByText('Password updated. Log in with your new password.'),
    ).toBeOnTheScreen();
  });

  it('pre-fills the email from the pending login email', async () => {
    setPendingLoginEmail('ada@example.com');

    await render(<LoginScreen />);

    expect(screen.getByDisplayValue('ada@example.com')).toBeOnTheScreen();
    expect(getPendingVerificationEmail()).toBeNull();
  });
});
