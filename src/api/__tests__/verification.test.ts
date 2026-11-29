import { http, HttpResponse } from 'msw';

import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  confirmVerificationCodeNetworkError,
  confirmVerificationCodeWrong,
  sendVerificationCodeNetworkError,
} from '@/test-utils/msw/handlers';

import {
  confirmVerificationCode,
  sendVerificationCode,
} from '../endpoints/verification';

describe('sendVerificationCode', () => {
  it('sends { email } and maps success', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/send-verification-code`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'Verification code sent to your email address.',
          data: null,
        });
      }),
    );

    await expect(sendVerificationCode('ada@example.com')).resolves.toBe(
      'success',
    );
    expect(body).toEqual({ email: 'ada@example.com' });
  });

  it('maps a network failure to network', async () => {
    server.use(sendVerificationCodeNetworkError);

    await expect(sendVerificationCode('ada@example.com')).resolves.toBe(
      'network',
    );
  });

  it('maps an unknown response to unknown', async () => {
    server.use(
      http.post(`${API_URL}/send-verification-code`, () =>
        HttpResponse.json({ status: false, message: 'nope', data: null }),
      ),
    );

    await expect(sendVerificationCode('ada@example.com')).resolves.toBe(
      'unknown',
    );
  });
});

describe('confirmVerificationCode', () => {
  it('sends { email, code } and maps success', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/confirm-verification-code`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'Email verified successfully.',
          data: null,
        });
      }),
    );

    await expect(
      confirmVerificationCode('ada@example.com', '123456'),
    ).resolves.toEqual({ kind: 'success' });
    expect(body).toEqual({ email: 'ada@example.com', code: '123456' });
  });

  it('maps a wrong code', async () => {
    server.use(confirmVerificationCodeWrong);

    await expect(
      confirmVerificationCode('ada@example.com', '000000'),
    ).resolves.toEqual({ kind: 'wrong-code' });
  });

  it('maps a network failure to network', async () => {
    server.use(confirmVerificationCodeNetworkError);

    await expect(
      confirmVerificationCode('ada@example.com', '123456'),
    ).resolves.toEqual({ kind: 'network' });
  });
});
