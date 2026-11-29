import { fetchOrder, fetchOrders, OrderSchema } from '../endpoints/orders';
import {
  getUserOrderNotFound,
  getUserOrdersSuccess,
  orderFixture,
} from '@/test-utils/msw/orders';
import { server } from '@/test-utils/msw/server';

describe('orders endpoint', () => {
  it('strips private store-owner and user fields from state', () => {
    const parsed = OrderSchema.parse(orderFixture);
    const json = JSON.stringify(parsed);

    // Declared fields survive.
    expect(parsed.id).toBe(426);
    expect(parsed.item.subtotal).toBe(40000);
    expect(parsed.transaction.order_total).toBe(40000);

    // Fake private keys never reach state (Zod strips unknown keys).
    expect(json).not.toContain('PRIVATE_OWNER_EMAIL');
    expect(json).not.toContain('PRIVATE_OWNER_PHONE');
    expect(json).not.toContain('PRIVATE_TX_ID');
    expect(json).not.toContain('PRIVATE_USER_EMAIL');
    expect(json).not.toContain('PRIVATE_USER_PHONE');
    expect(json).not.toContain('vendor_fee');
    expect(json).not.toContain('product_id');
    expect(json).not.toContain('transaction_id');
  });

  it('fetchOrders returns the parsed list', async () => {
    server.use(getUserOrdersSuccess);

    const result = await fetchOrders();

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(426);
    expect(result[0].item.name).toBe('Black Printed Tribal Pattern Hoodie');
  });

  it('accepts order items with units -1 (makeup service orders)', () => {
    const parsed = OrderSchema.parse({
      ...orderFixture,
      units: -1,
    });

    expect(parsed.item.units).toBe(-1);
  });

  it('accepts populated relations serialized as single objects', () => {
    const parsed = OrderSchema.parse({
      ...orderFixture,
      sizes: { size: 'M' },
      color: { name: 'Red' },
      logistic: { name: 'Kikae Logistics', area: 'Ugbowo' },
    });

    expect(parsed.item.size).toBe('M');
    expect(parsed.item.color).toBe('Red');
    expect(parsed.delivery.logistic_name).toBe('Kikae Logistics');
    expect(parsed.delivery.area).toBe('Ugbowo');
  });

  it('accepts null money fields (nullable decimal columns)', () => {
    const parsed = OrderSchema.parse({
      ...orderFixture,
      transportation_fee: null,
      transaction: {
        ...orderFixture.transaction,
        order_total: null,
        logistic_fee: null,
        amount_paid: null,
      },
    });

    expect(parsed.delivery.transportation_fee).toBe(0);
    expect(parsed.transaction.order_total).toBe(0);
    expect(parsed.transaction.logistic_fee).toBe(0);
    expect(parsed.transaction.amount_paid).toBe(0);
  });

  it('fetchOrder returns null when the order is not found', async () => {
    server.use(getUserOrderNotFound);

    await expect(fetchOrder(999)).resolves.toBeNull();
  });
});
