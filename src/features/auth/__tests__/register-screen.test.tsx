import type { ReactNode } from 'react';

import { http, HttpResponse } from 'msw';

import { fireEvent, render, screen, waitFor } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import {
  AUTH_URL,
  registerEmailExists,
  registerNetworkError,
} from '@/test-utils/msw/handlers';

import { register } from '@/api/endpoints/register';
import { RegisterScreen } from '../register-screen';
import {
  clearPendingVerificationEmail,
  getPendingVerificationEmail,
} from '../verification-flow';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/api/endpoints/register', () => {
  const actual = jest.requireActual('@/api/endpoints/register');
  return { ...actual, register: jest.fn(actual.register) };
});

const mockRegister = register as jest.MockedFunction<typeof register>;

async function fillValidForm() {
  await fireEvent.changeText(screen.getByLabelText('First name'), 'Ada');
  await fireEvent.changeText(screen.getByLabelText('Last name'), 'Okafor');
  await fireEvent.changeText(
    screen.getByLabelText('Phone number'),
    '09038692680',
  );
  await fireEvent.changeText(screen.getByLabelText('Email'), 'ada@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'Password1!');
  await fireEvent.changeText(
    screen.getByLabelText('Confirm password'),
    'Password1!',
  );
}

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearPendingVerificationEmail();
  });

  it('shows inline errors and makes no request on empty submit', async () => {
    let called = false;
    server.use(
      http.post(`${AUTH_URL}/register`, () => {
        called = true;
        return HttpResponse.json({ message: 'ok' });
      }),
    );

    await render(<RegisterScreen />);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account' }),
    );

    expect(await screen.findByText('First name is required')).toBeOnTheScreen();
    expect(screen.getByText('Last name is required')).toBeOnTheScreen();
    expect(screen.getByText('Phone number is required')).toBeOnTheScreen();
    expect(screen.getByText('Email is required')).toBeOnTheScreen();
    expect(
      screen.getByText('Password must be at least 8 characters'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Confirm your password')).toBeOnTheScreen();
    expect(called).toBe(false);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('normalizes the phone and navigates to verify-email on success', async () => {
    let body: unknown;
    server.use(
      http.post(`${AUTH_URL}/register`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          message: 'Your account has been created successfully.',
          user: { id: 2 },
        });
      }),
    );

    await render(<RegisterScreen />);
    await fillValidForm();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account' }),
    );

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/verify-email'),
    );
    expect(getPendingVerificationEmail()).toBe('ada@example.com');
    expect(body).toEqual({
      email: 'ada@example.com',
      lname: 'Okafor',
      password: 'Password1!',
      password_confirmation: 'Password1!',
      fname: 'Ada',
      phone: '234,9038692680',
      address: '',
      referrer_code: '',
    });
  });

  it('shows an inline error for a duplicate email', async () => {
    server.use(registerEmailExists);

    await render(<RegisterScreen />);
    await fillValidForm();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account' }),
    );

    expect(
      await screen.findByText('This email is already registered.'),
    ).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('shows the offline banner and preserves typed values on network failure', async () => {
    server.use(registerNetworkError);

    await render(<RegisterScreen />);
    await fillValidForm();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account' }),
    );

    expect(
      await screen.findByText("You're offline — check your connection"),
    ).toBeOnTheScreen();
    expect(screen.getByDisplayValue('ada@example.com')).toBeOnTheScreen();
  });

  it('shows the timeout banner, not offline, on a server timeout', async () => {
    mockRegister.mockResolvedValueOnce({ kind: 'timeout' });

    await render(<RegisterScreen />);
    await fillValidForm();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account' }),
    );

    expect(
      await screen.findByText(
        'The server took too long to respond. Please try again.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText("You're offline — check your connection"),
    ).not.toBeOnTheScreen();
  });

  it('rejects mismatched passwords', async () => {
    await render(<RegisterScreen />);
    await fireEvent.changeText(screen.getByLabelText('First name'), 'Ada');
    await fireEvent.changeText(screen.getByLabelText('Last name'), 'Okafor');
    await fireEvent.changeText(
      screen.getByLabelText('Phone number'),
      '09038692680',
    );
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ada@example.com',
    );
    await fireEvent.changeText(screen.getByLabelText('Password'), 'Password1!');
    await fireEvent.changeText(
      screen.getByLabelText('Confirm password'),
      'Different1!',
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account' }),
    );

    expect(await screen.findByText('Passwords do not match')).toBeOnTheScreen();
  });
});
