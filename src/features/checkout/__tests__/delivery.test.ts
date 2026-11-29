import { buildBuyNowProducts, buildCartProducts } from '../delivery';

describe('buildCartProducts', () => {
  it('maps included lines to preflight products with area_id', () => {
    expect(
      buildCartProducts(
        [
          { product: { id: 243 }, units: 2 },
          { product: { id: 244 }, units: 1 },
        ],
        10,
      ),
    ).toEqual([
      { product_id: 243, units: 2, area_id: 10 },
      { product_id: 244, units: 1, area_id: 10 },
    ]);
  });
});

describe('buildBuyNowProducts', () => {
  it('maps the freebie to a single product at quantity 1', () => {
    expect(buildBuyNowProducts({ id: 2 }, 11)).toEqual([
      { product_id: 2, units: 1, area_id: 11 },
    ]);
  });
});
