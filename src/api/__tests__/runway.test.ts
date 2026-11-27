import { RunwayVideoSchema } from '@/api/endpoints/runway';
import { runwayRawData } from '@/test-utils/msw/handlers';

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
