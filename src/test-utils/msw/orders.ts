import { http, HttpResponse } from 'msw';

import { API_URL } from './handlers';

/**
 * Orders fixtures for Jest MSW. The order shape is from the captured
 * `/getUserOrders` response (2026-11-23); the extra private keys (`shop.*`,
 * `transaction.transaction_id`, `transaction.user`, `item.product_id`) are
 * FAKE and present only so the schema-privacy test can prove Zod strips them.
 */

export const orderFixture = {
  id: 426,
  status: 'order_placed',
  settled: 0,
  created_at: '2026-11-21T11:30:19.000000Z',
  updated_at: '2026-11-21T11:30:19.000000Z',
  item: {
    product_id: 243,
    name: 'Black Printed Tribal Pattern Hoodie',
    units: 2,
    unit_price: 20000,
    subtotal: 40000,
    size: '30',
    color: 'Black',
    category: 'Unisex & Streetwear',
    subcategory: 'Top Wear',
    type: 'Hoodies',
    media_url: 'profile-pic/Qu1w5Xuns3CIKRbndy8siEPAVw8w5ZudngJ9WIPc.webp',
  },
  shop: {
    id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
    name: 'Dexha Fashion',
    slug: 'dexha-fashion',
    area: 'Area 2',
    state: 'Abia',
    vendor_fee: '3200.00',
    owner_email: 'PRIVATE_OWNER_EMAIL@example.com',
    owner_phone: 'PRIVATE_OWNER_PHONE',
  },
  delivery: {
    logistic_id: 13,
    logistic_name: 'King Face',
    area: 'Ugbowo',
    city: 'Ugbowo',
    state: 'Edo',
    address: null,
    transportation_fee: '0.00',
  },
  transaction: {
    id: 374,
    tx_ref: 'TX-6OUE7CLVRMGY',
    transaction_id: 'PRIVATE_TX_ID',
    status: 'success',
    amount_paid: '42000.00',
    order_total: '40000.00',
    logistic_fee: '2000.00',
    settled: 0,
    user: {
      email: 'PRIVATE_USER_EMAIL@example.com',
      phone: 'PRIVATE_USER_PHONE',
    },
  },
};

/**
 * The order total (₦36,000) deliberately differs from the item subtotal sum
 * (₦40,000) — the client must render the server's total, never recompute it.
 */
export const orderFixtureAdjustedTotal = {
  ...orderFixture,
  transaction: {
    ...orderFixture.transaction,
    amount_paid: '38000.00',
    order_total: '36000.00',
    logistic_fee: '2000.00',
  },
};

export const ordersFixture = [orderFixture];

export const getUserOrdersSuccess = http.post(`${API_URL}/getUserOrders`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: ordersFixture }),
);

export const getUserOrdersEmpty = http.post(`${API_URL}/getUserOrders`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: [] }),
);

export const getUserOrdersServerError = http.post(
  `${API_URL}/getUserOrders`,
  () => HttpResponse.json({ message: 'Server error' }, { status: 500 }),
);

export const getUserOrdersNetworkError = http.post(
  `${API_URL}/getUserOrders`,
  () => HttpResponse.error(),
);

export const getUserOrderSuccess = http.post(`${API_URL}/getUserOrders`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: orderFixture }),
);

export const getUserOrderAdjustedTotal = http.post(
  `${API_URL}/getUserOrders`,
  () =>
    HttpResponse.json({
      status: true,
      message: 'ok',
      data: orderFixtureAdjustedTotal,
    }),
);

export const getUserOrderNotFound = http.post(`${API_URL}/getUserOrders`, () =>
  HttpResponse.json({ status: true, message: 'ok', data: null }),
);

export const updateOrderSuccess = http.post(`${API_URL}/updateOrder`, () =>
  HttpResponse.json({ status: true, message: 'Order updated' }),
);

export const returnOrderSuccess = http.post(`${API_URL}/returns`, () =>
  HttpResponse.json({ status: true, message: 'Return requested' }),
);
