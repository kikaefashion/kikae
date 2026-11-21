import { http, HttpResponse } from 'msw';

import {
  API_URL,
  currentUser,
  initiatePaymentServerError,
  logistics,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { act, fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { addPendingReference } from '../pending';
import { openPaystack } from '../open-paystack';
import { PayButton, type PayButtonProps } from '../pay-button';

jest.mock('../pending', () => ({
  addPendingReference: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../open-paystack', () => ({
  openPaystack: jest.fn(),
}));
jest.mock('../callback-url', () => ({
  buildCallbackUrl: jest.fn(() => 'https://www.kikae.com.ng/payment'),
}));

const addPendingMock = jest.mocked(addPendingReference);
const openMock = jest.mocked(openPaystack);

const baseProps: PayButtonProps = {
  address: currentUser.addresses[0],
  logistic: logistics[0],
  initiate: { kind: 'cart', cartIds: [738] },
  finalTotal: 14000,
  preflightFresh: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PayButton', () => {
  it('sends one initiate with the exact body, never a total', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/payments/initiate`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          authorization_url: 'https://checkout.paystack.com/x',
          reference: 'TX-1',
        });
      }),
    );

    await render(<PayButton {...baseProps} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pay ₦14,000' }));

    await waitFor(() => expect(openMock).toHaveBeenCalled());
    expect(body).toEqual({
      callback_url: 'https://www.kikae.com.ng/payment',
      delivery_address: '1 Example Street',
      coupon_code: '',
      area_id: 10,
      phone_number: '234,8000000000',
      city: 'Ikeja',
      state: 'Lagos',
      cart_ids: [738],
    });
    expect(JSON.stringify(body)).not.toMatch(/total|amount|price/i);
  });

  it('persists the reference before opening Paystack', async () => {
    server.use(
      http.post(`${API_URL}/payments/initiate`, () =>
        HttpResponse.json({
          status: true,
          authorization_url: 'https://checkout.paystack.com/x',
          reference: 'TX-1',
        }),
      ),
    );

    await render(<PayButton {...baseProps} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pay ₦14,000' }));

    await waitFor(() => expect(openMock).toHaveBeenCalled());
    expect(addPendingMock).toHaveBeenCalledWith('TX-1');
    expect(addPendingMock.mock.invocationCallOrder[0]).toBeLessThan(
      openMock.mock.invocationCallOrder[0],
    );
  });

  it('a double tap sends exactly one initiate', async () => {
    let calls = 0;
    server.use(
      http.post(`${API_URL}/payments/initiate`, () => {
        calls += 1;
        return new Promise<Response>(() => {});
      }),
    );

    await render(<PayButton {...baseProps} />);
    const button = screen.getByRole('button', { name: 'Pay ₦14,000' });

    await act(async () => {
      fireEvent.press(button);
      fireEvent.press(button);
      await Promise.resolve();
    });

    expect(calls).toBe(1);
    expect(openMock).not.toHaveBeenCalled();
  });

  it('keeps Pay disabled for a free total', async () => {
    await render(<PayButton {...baseProps} finalTotal={0} />);
    expect(
      screen.getByText("Free orders aren't available yet"),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Pay' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  it('disables Pay without an address', async () => {
    await render(<PayButton {...baseProps} address={null} />);
    expect(screen.getByText('Choose an address')).toBeOnTheScreen();
  });

  it('shows an inline error with Retry and creates no pending entry on failure', async () => {
    server.use(initiatePaymentServerError);
    await render(<PayButton {...baseProps} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pay ₦14,000' }));

    expect(
      await screen.findByText("Couldn't start payment. Please try again."),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
    expect(addPendingMock).not.toHaveBeenCalled();
  });
});
