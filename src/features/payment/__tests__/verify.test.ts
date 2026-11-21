import { verifyPaymentServerError } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

import { fetchVerifyOutcome, parseVerifyOutcome } from '../verify';

describe('parseVerifyOutcome', () => {
  it('distinguishes first-time success from already-processed', () => {
    expect(
      parseVerifyOutcome(200, {
        success: true,
        message: 'Payment verified successfully',
      }),
    ).toEqual({ kind: 'success' });
    expect(
      parseVerifyOutcome(200, {
        success: true,
        message: 'Payment already processed',
      }),
    ).toEqual({ kind: 'already-processed' });
  });

  it('never treats a callback URL alone as success', () => {
    expect(
      parseVerifyOutcome(200, {
        authorization_url: 'https://checkout.paystack.com/x',
      }),
    ).toEqual({ kind: 'pending', reason: 'unknown-shape' });
  });

  it('distinguishes terminal failed from amount mismatch', () => {
    expect(
      parseVerifyOutcome(200, { success: false, message: 'Payment failed' }),
    ).toEqual({
      kind: 'failed',
      reason: 'failed',
    });
    expect(
      parseVerifyOutcome(400, { success: false, message: 'Amount mismatch' }),
    ).toEqual({
      kind: 'failed',
      reason: 'amount-mismatch',
    });
  });

  it('maps 404 to not-found', () => {
    expect(
      parseVerifyOutcome(404, { success: false, message: 'Payment not found' }),
    ).toEqual({
      kind: 'not-found',
    });
  });

  it('maps 5xx to a retryable pending', () => {
    expect(
      parseVerifyOutcome(500, {
        success: false,
        message: 'Payment verification failed',
      }),
    ).toEqual({ kind: 'pending', reason: 'server-error' });
  });

  it('maps unknown shapes to pending, never success', () => {
    expect(parseVerifyOutcome(200, { data: 'unexpected' })).toEqual({
      kind: 'pending',
      reason: 'unknown-shape',
    });
    expect(parseVerifyOutcome(200, null)).toEqual({
      kind: 'pending',
      reason: 'unknown-shape',
    });
  });
});

describe('fetchVerifyOutcome', () => {
  it('never logs the reference on a server error', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    server.use(verifyPaymentServerError);

    await expect(fetchVerifyOutcome('TX-SECRET')).resolves.toEqual({
      kind: 'pending',
      reason: 'server-error',
    });

    const output = [...errorSpy.mock.calls, ...warnSpy.mock.calls]
      .flat()
      .join(' ');
    expect(output).not.toContain('TX-SECRET');
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
