import type { SearchProduct } from '@/api/endpoints/search';

import {
  filterByDrilldown,
  normalizeSort,
  sortProducts,
  toCardProduct,
} from '../selectors';

const product = (overrides: Partial<SearchProduct> = {}): SearchProduct => ({
  id: 1,
  name: 'P1',
  price: 100,
  old_price: null,
  units: 1,
  thrift: false,
  ratings: [],
  media: [{ url: 'profile-pic/a.webp' }],
  shop: { id: 's1', name: 'Shop' },
  likes: [],
  ...overrides,
});

describe('normalizeSort', () => {
  it('defaults to newest and rejects unknown values', () => {
    expect(normalizeSort(undefined)).toBe('newest');
    expect(normalizeSort('bogus')).toBe('newest');
    expect(normalizeSort('price_low')).toBe('price_low');
  });
});

describe('sortProducts', () => {
  const products = [
    product({ id: 1, name: 'A', price: 300, ratings: [{ rating: 3 }] }),
    product({ id: 2, name: 'B', price: 100, ratings: [{ rating: 5 }] }),
    product({ id: 3, name: 'C', price: 200, ratings: [{ rating: 4 }] }),
  ];

  it('sorts newest by id desc by default', () => {
    expect(sortProducts(products, 'newest').map((p) => p.id)).toEqual([3, 2, 1]);
  });

  it('sorts price low to high', () => {
    expect(sortProducts(products, 'price_low').map((p) => p.price)).toEqual([
      100, 200, 300,
    ]);
  });

  it('sorts price high to low', () => {
    expect(sortProducts(products, 'price_high').map((p) => p.price)).toEqual([
      300, 200, 100,
    ]);
  });

  it('sorts top rated descending', () => {
    expect(sortProducts(products, 'rating').map((p) => p.id)).toEqual([2, 3, 1]);
  });

  it('does not mutate the input array', () => {
    const copy = [...products];
    sortProducts(products, 'price_low');
    expect(products).toEqual(copy);
  });
});

describe('filterByDrilldown', () => {
  const products = [
    product({ id: 1, product_subcategory_id: 10, product_type_id: 43 }),
    product({ id: 2, product_subcategory_id: 11, product_type_id: 44 }),
  ];

  it('narrows by subcategory and type id', () => {
    expect(filterByDrilldown(products, '10').map((p) => p.id)).toEqual([1]);
    expect(filterByDrilldown(products, undefined, '44').map((p) => p.id)).toEqual(
      [2],
    );
  });

  it('returns all products when no drill-down is selected', () => {
    expect(filterByDrilldown(products).map((p) => p.id)).toEqual([1, 2]);
  });
});

describe('toCardProduct', () => {
  it('maps shop name and first media url', () => {
    const card = toCardProduct(product({ name: 'Hoodie', price: 20000 }));
    expect(card.storeName).toBe('Shop');
    expect(card.price).toBe(20000);
    expect(card.imageUrl).toContain('profile-pic/a.webp');
  });

  it('falls back to an empty store name when shop is null', () => {
    const card = toCardProduct(product({ shop: null }));
    expect(card.storeName).toBe('');
  });
});
