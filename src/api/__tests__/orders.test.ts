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

  it('fetchOrder returns null when the order is not found', async () => {
    server.use(getUserOrderNotFound);

    await expect(fetchOrder(999)).resolves.toBeNull();
  });
});
