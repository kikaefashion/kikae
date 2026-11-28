import { http, HttpResponse } from 'msw';

import { server } from '@/test-utils/msw/server';
import {
  AUTH_URL,
  registerEmailExists,
  registerNetworkError,
} from '@/test-utils/msw/handlers';

import { register, RegisterResponseSchema } from '../endpoints/register';

const validInput = {
  fname: 'Ada',
  lname: 'Okafor',
  email: 'ada@example.com',
  phone: '234,9038692680',
  password: 'Password1!',
  password_confirmation: 'Password1!',
  referrer_code: '',
};

describe('register', () => {
  it('sends the exact body and maps success without leaking private fields', async () => {
    let body: unknown;
    server.use(
      http.post(`${AUTH_URL}/register`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          message: 'Your account has been created successfully.',
          user: {
            id: 2,
            code: '123456',
            email_verification_code: '654321',
            my_code: 'ABC123',
            password: 'should-never-leak',
          },
        });
      }),
    );

    await expect(register(validInput)).resolves.toEqual({ kind: 'success' });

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

  it('maps a duplicate email to email-exists', async () => {
    server.use(registerEmailExists);

    await expect(register(validInput)).resolves.toEqual({
      kind: 'email-exists',
    });
  });

  it('maps a network failure to network', async () => {
    server.use(registerNetworkError);

    await expect(register(validInput)).resolves.toEqual({ kind: 'network' });
  });

  it('maps a hanging request to timeout, not network', async () => {
    server.use(http.post(`${AUTH_URL}/register`, () => new Promise(() => {})));

    await expect(register(validInput, { timeoutMs: 20 })).resolves.toEqual({
      kind: 'timeout',
    });
  });

  it('strips private fields (code / OTP) from the response', () => {
    const parsed = RegisterResponseSchema.safeParse({
      message: 'Your account has been created successfully.',
      user: {
        code: '123456',
        email_verification_code: '654321',
        my_code: 'ABC123',
        password: 'should-never-leak',
      },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        message: 'Your account has been created successfully.',
      });
      expect(parsed.data).not.toHaveProperty('user');
      expect(parsed.data).not.toHaveProperty('code');
      expect(parsed.data).not.toHaveProperty('email_verification_code');
    }
  });
});
