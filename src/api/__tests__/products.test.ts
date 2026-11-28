import { ProductListSchema } from '@/api/endpoints/products';
import { productsRawData } from '@/test-utils/msw/handlers';

describe('ProductListSchema', () => {
  it('drops private store-owner fields and unused product fields', () => {
    const parsed = ProductListSchema.parse(productsRawData[0]);

    expect(parsed.shop).not.toHaveProperty('email');
    expect(parsed.shop).not.toHaveProperty('phone');
    expect(parsed.shop).not.toHaveProperty('balance');
    expect(parsed.shop).not.toHaveProperty('hash');
    expect(parsed.shop).not.toHaveProperty('user');
    expect(parsed.shop).not.toHaveProperty('subscriptions');
    expect(parsed).not.toHaveProperty('old_price');
    expect(parsed).not.toHaveProperty('units');
    expect(parsed).not.toHaveProperty('thrift');
  });

  it('coerces isMakeup and keeps only the coverage area (not the fee)', () => {
    const parsed = ProductListSchema.parse(productsRawData[0]);

    expect(parsed.isMakeup).toBe(true);
    expect(parsed.coverages[0]).toEqual({ area: 'Ugbowo' });
    expect(parsed.offer).toBe('both');
    expect(parsed.state).toEqual({ name: 'Edo' });
  });
});
