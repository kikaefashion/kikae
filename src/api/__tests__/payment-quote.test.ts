import { http, HttpResponse } from 'msw';

import { queryKeys } from '../query-keys';
import { fetchPaymentQuote } from '../endpoints/payment-quote';
import { API_URL, paymentQuote } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

describe('payment quote', () => {
  it('sends the exact preflight body (products + empty coupon_code)', async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/getPayment`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(paymentQuote);
      }),
    );

    await fetchPaymentQuote({
      products: [{ product_id: 243, units: 2, area_id: 10 }],
    });

    expect(body).toEqual({
      products: [{ product_id: 243, units: 2, area_id: 10 }],
      coupon_code: '',
    });
  });

  it('parses the server totals verbatim', async () => {
    server.use(
      http.post(`${API_URL}/getPayment`, () =>
        HttpResponse.json(paymentQuote),
      ),
    );

    await expect(
      fetchPaymentQuote({ products: [{ product_id: 2, units: 1, area_id: 10 }] }),
    ).resolves.toEqual(paymentQuote);
  });

  it('keys the preflight by its products so an out-of-order response cannot overwrite a newer one', () => {
    const areaA = queryKeys.paymentQuote([
      { product_id: 1, units: 1, area_id: 10 },
    ]);
    const areaB = queryKeys.paymentQuote([
      { product_id: 1, units: 1, area_id: 11 },
    ]);

    expect(areaA).not.toEqual(areaB);
  });
});
