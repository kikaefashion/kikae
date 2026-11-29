import { http, HttpResponse } from 'msw';

import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  sendResetCodeNetworkError,
  updatePasswordNetworkError,
  verifyResetCodeNetworkError,
  verifyResetCodeWrong,
} from '@/test-utils/msw/handlers';

import {
  sendResetCode,
  updatePassword,
  verifyResetCode,
  VerifyResetCodeDataSchema,
} from '../endpoints/password-reset';

describe('sendResetCode', () => {
  it('sends { email } and maps success', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/sendCode`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'Reset code sent to your email address.',
          data: null,
        });
      }),
    );

    await expect(sendResetCode('ada@example.com')).resolves.toBe('success');
    expect(body).toEqual({ email: 'ada@example.com' });
  });

  it('treats a not-registered response as success (no enumeration)', async () => {
    server.use(
      http.post(`${API_URL}/sendCode`, () =>
        HttpResponse.json({
          status: false,
          message: 'This email is not registered.',
          data: null,
        }),
      ),
    );

    await expect(sendResetCode('ada@example.com')).resolves.toBe('success');
  });

  it('maps a network failure to network', async () => {
    server.use(sendResetCodeNetworkError);

    await expect(sendResetCode('ada@example.com')).resolves.toBe('network');
  });

  it('maps a hanging request to timeout', async () => {
    server.use(http.post(`${API_URL}/sendCode`, () => new Promise(() => {})));

    await expect(
      sendResetCode('ada@example.com', { timeoutMs: 20 }),
    ).resolves.toBe('timeout');
  });
});

describe('verifyResetCode', () => {
  it('sends { email, code } and returns the user id', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/verifyCode`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'Reset code verified.',
          data: { id: 42, code: '123456', email_verification_code: '654321' },
        });
      }),
    );

    await expect(verifyResetCode('ada@example.com', '123456')).resolves.toEqual(
      { kind: 'success', userId: 42 },
    );
    expect(body).toEqual({ email: 'ada@example.com', code: '123456' });
  });

  it('maps a wrong code', async () => {
    server.use(verifyResetCodeWrong);

    await expect(verifyResetCode('ada@example.com', '000000')).resolves.toEqual(
      { kind: 'wrong-code' },
    );
  });

  it('maps a network failure to network', async () => {
    server.use(verifyResetCodeNetworkError);

    await expect(verifyResetCode('ada@example.com', '123456')).resolves.toEqual(
      { kind: 'network' },
    );
  });
});

describe('updatePassword', () => {
  it('sends { id, password, confirmed } and maps success', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/updatePassword`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ status: true, message: 'ok', data: null });
      }),
    );

    await expect(
      updatePassword(42, 'NewPassword1!', 'NewPassword1!'),
    ).resolves.toBe('success');
    expect(body).toEqual({
      id: 42,
      password: 'NewPassword1!',
      confirmed: 'NewPassword1!',
    });
  });

  it('maps a network failure to network', async () => {
    server.use(updatePasswordNetworkError);

    await expect(
      updatePassword(42, 'NewPassword1!', 'NewPassword1!'),
    ).resolves.toBe('network');
  });
});

describe('VerifyResetCodeDataSchema', () => {
  it('strips the private code fields so they never reach state', () => {
    const parsed = VerifyResetCodeDataSchema.parse({
      id: 42,
      code: '123456',
      email_verification_code: '654321',
      my_code: 'ABC123',
      password: 'should-never-leak',
    });

    expect(parsed).toEqual({ id: 42 });
    expect(parsed).not.toHaveProperty('code');
    expect(parsed).not.toHaveProperty('email_verification_code');
    expect(parsed).not.toHaveProperty('my_code');
    expect(parsed).not.toHaveProperty('password');
  });
});
