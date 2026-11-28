import { RunwayVideoSchema, StoreRunwayRowSchema } from '@/api/endpoints/runway';
import { runwayRawData, storeRunwayRawData } from '@/test-utils/msw/handlers';

describe('RunwayVideoSchema', () => {
  it('drops private store-owner data, ratings, reviews and size fields', () => {
    const parsed = RunwayVideoSchema.parse(runwayRawData[0]);

    expect(parsed).not.toHaveProperty('store_products');
    expect(parsed).not.toHaveProperty('original_size_bytes');
    expect(parsed).not.toHaveProperty('compressed_size_bytes');

    const product = parsed.products[0].product;
    expect(product).not.toHaveProperty('shop');
    expect(product).not.toHaveProperty('ratings');
    expect(product).not.toHaveProperty('reviews');
    expect(product).not.toHaveProperty('likes');

    expect(parsed.comments[0].user).not.toHaveProperty('email');
    expect(parsed.comments[0]).not.toHaveProperty('updated_at');
  });

  it('accepts unknown and missing compression_status (never hides a video)', () => {
    expect(RunwayVideoSchema.parse(runwayRawData[1]).compression_status).toBe(
      'skipped',
    );

    const missing = RunwayVideoSchema.parse({
      ...runwayRawData[0],
      compression_status: undefined,
    });
    expect(missing.compression_status).toBeUndefined();
  });
});

describe('StoreRunwayRowSchema', () => {
  it('drops the heavy feed fields (url, products, comments, likes)', () => {
    const parsed = StoreRunwayRowSchema.parse(storeRunwayRawData[0]);

    expect(parsed).not.toHaveProperty('url');
    expect(parsed).not.toHaveProperty('products');
    expect(parsed).not.toHaveProperty('comments');
    expect(parsed).not.toHaveProperty('likes');
    expect(parsed).toEqual({
      id: 24,
      store_id: 'store-1',
      title: 'Bridal glam tutorial',
      description: 'How to achieve a flawless bridal look.',
      created_at: '2026-05-29T05:41:03.000000Z',
      likes_count: 12,
      comments_count: 3,
    });
  });

  it('normalizes a null description to an empty string', () => {
    const parsed = StoreRunwayRowSchema.parse(storeRunwayRawData[1]);
    expect(parsed.description).toBe('');
  });
});
