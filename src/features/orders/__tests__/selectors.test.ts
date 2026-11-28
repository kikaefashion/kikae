import type { Order } from '@/api/endpoints/orders';

import {
  formatOrderDate,
  newestFirst,
  ORDERS_PAGE_SIZE,
  visibleOrders,
} from '../selectors';

function makeOrder(id: number, createdAt: string): Order {
  return {
    id,
    status: 'order_placed',
    created_at: createdAt,
    item: {
      name: `Product ${id}`,
      units: 1,
      unit_price: 1000,
      subtotal: 1000,
      size: null,
      color: null,
      media_url: null,
    },
    delivery: {
      logistic_name: null,
      area: null,
      city: null,
      state: null,
      address: null,
      transportation_fee: 0,
    },
    transaction: {
      tx_ref: `TX-${id}`,
      order_total: 1000,
      logistic_fee: 0,
      amount_paid: 1000,
    },
  };
}

describe('orders selectors', () => {
  it('sorts newest first by created_at', () => {
    const orders = [
      makeOrder(1, '2026-11-20T00:00:00.000Z'),
      makeOrder(2, '2026-11-22T00:00:00.000Z'),
      makeOrder(3, '2026-11-21T00:00:00.000Z'),
    ];

    expect(newestFirst(orders).map((order) => order.id)).toEqual([2, 3, 1]);
  });

  it('slices client-side without mutating the input', () => {
    const orders = Array.from({ length: 25 }, (_, index) =>
      makeOrder(
        index + 1,
        `2026-11-${String(index + 1).padStart(2, '0')}T00:00:00.000Z`,
      ),
    );

    expect(visibleOrders(orders, ORDERS_PAGE_SIZE)).toHaveLength(10);
    expect(visibleOrders(orders, 25)).toHaveLength(25);
    expect(orders).toHaveLength(25);
  });

  it('formats a short date and rejects invalid input', () => {
    expect(formatOrderDate('not-a-date')).toBe('');
    expect(formatOrderDate('2026-11-21T11:30:19.000000Z')).toBe('21 Nov 2026');
  });

  it('sorts Laravel microsecond timestamps newest first', () => {
    const orders = [
      makeOrder(1, '2026-11-20T00:00:00.000000Z'),
      makeOrder(2, '2026-11-22T00:00:00.000000Z'),
      makeOrder(3, '2026-11-21T00:00:00.000000Z'),
    ];

    expect(newestFirst(orders).map((order) => order.id)).toEqual([2, 3, 1]);
  });
});
