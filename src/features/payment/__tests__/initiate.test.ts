import { http, HttpResponse } from 'msw';

import { API_URL } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

import {
  buildInitiateBody,
  fetchInitiatePayment,
  InitiateSchema,
  type InitiateInput,
} from '../initiate';

const cartInput: InitiateInput = {
  mode: { kind: 'cart', cartIds: [738, 739] },
  deliveryAddress: '1 Example Street',
  phoneNumber: '234,8000000000',
  areaName: 'Ikeja',
  stateName: 'Lagos',
  areaId: 10,
  couponCode: '',
  callbackUrl: 'https://www.kikae.com.ng/payment',
};

describe('buildInitiateBody', () => {
  it('builds the exact cart-mode body (ids + address, never a total)', () => {
    expect(buildInitiateBody(cartInput)).toEqual({
      callback_url: 'https://www.kikae.com.ng/payment',
      delivery_address: '1 Example Street',
      coupon_code: '',
      area_id: 10,
      phone_number: '234,8000000000',
      city: 'Ikeja',
      state: 'Lagos',
      cart_ids: [738, 739],
    });
  });

  it('builds the buyNow body with products[].area_id', () => {
    expect(
      buildInitiateBody({
        ...cartInput,
        mode: { kind: 'buyNow', productId: 2, units: 1 },
      }),
    ).toEqual({
      callback_url: 'https://www.kikae.com.ng/payment',
      delivery_address: '1 Example Street',
      coupon_code: '',
      area_id: 10,
      phone_number: '234,8000000000',
      city: 'Ikeja',
      state: 'Lagos',
      products: [{ product_id: 2, units: 1, area_id: 10 }],
    });
  });

  it('never contains a total field', () => {
    const body = buildInitiateBody(cartInput);
    const json = JSON.stringify(body);
    expect(
      Object.keys(body).some((key) => /total|amount|price/i.test(key)),
    ).toBe(false);
    expect(/total|amount|price/i.test(json)).toBe(false);
  });
});

describe('fetchInitiatePayment', () => {
  it('POSTs the exact body and returns authorization_url + reference + callback_url', async () => {
    let captured: unknown;
    server.use(
      http.post(`${API_URL}/payments/initiate`, async ({ request }) => {
        captured = await request.json();
        return HttpResponse.json({
          status: true,
          authorization_url: 'https://checkout.paystack.com/x',
          reference: 'TX-ABC',
          payment_id: 383,
          amount_expected: 3700,
          callback_url: 'https://www.kikae.com.ng',
        });
      }),
    );

    await expect(fetchInitiatePayment(cartInput)).resolves.toEqual({
      authorizationUrl: 'https://checkout.paystack.com/x',
      reference: 'TX-ABC',
      callbackUrl: 'https://www.kikae.com.ng',
    });
    expect(captured).toEqual(buildInitiateBody(cartInput));
  });

  it('never logs the initiate response, reference or authorization_url', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    server.use(
      http.post(`${API_URL}/payments/initiate`, () =>
        HttpResponse.json({
          status: true,
          authorization_url: 'https://checkout.paystack.com/secret-token',
          reference: 'TX-SECRET',
          payment_id: 1,
          amount_expected: 14000,
          callback_url: 'https://www.kikae.com.ng/payment',
        }),
      ),
    );

    await expect(fetchInitiatePayment(cartInput)).resolves.toBeDefined();

    const output = [...errorSpy.mock.calls, ...warnSpy.mock.calls]
      .flat()
      .join(' ');
    expect(output).not.toContain('TX-SECRET');
    expect(output).not.toContain('secret-token');
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });
});

describe('InitiateSchema', () => {
  it('accepts exactly the six-field initiate response', () => {
    expect(
      InitiateSchema.safeParse({
        status: true,
        authorization_url: 'https://checkout.paystack.com/x',
        reference: 'TX-1',
        payment_id: 383,
        amount_expected: 3700,
        callback_url: 'https://www.kikae.com.ng',
      }).success,
    ).toBe(true);
  });

  it('rejects a response missing a contract field', () => {
    expect(
      InitiateSchema.safeParse({
        status: true,
        authorization_url: 'https://checkout.paystack.com/x',
        reference: 'TX-1',
        payment_id: 383,
        amount_expected: 3700,
      }).success,
    ).toBe(false);
  });

  it('rejects status other than true', () => {
    expect(
      InitiateSchema.safeParse({
        status: false,
        authorization_url: 'https://checkout.paystack.com/x',
        reference: 'TX-1',
        payment_id: 383,
        amount_expected: 3700,
        callback_url: 'https://www.kikae.com.ng',
      }).success,
    ).toBe(false);
  });
});
