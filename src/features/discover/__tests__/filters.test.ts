import type { SearchProduct } from '@/api/endpoints/search';

import {
  activeFilters,
  applyFilters,
  countActiveFilters,
  EMPTY_FILTERS,
  parseFilters,
  serializeFilters,
} from '../filters';

const product = (overrides: Partial<SearchProduct> = {}): SearchProduct => ({
  id: 1,
  name: 'P1',
  price: 100,
  old_price: null,
  units: 1,
  thrift: false,
  ratings: [],
  media: [],
  shop: { id: 's1', name: 'Shop' },
  likes: [],
  ...overrides,
});

describe('parseFilters', () => {
  it('parses valid params', () => {
    expect(
      parseFilters({
        minPrice: '10',
        maxPrice: '500',
        minRating: '4',
        thrift: '1',
      }),
    ).toEqual({ minPrice: 10, maxPrice: 500, minRating: 4, thrift: true });
  });

  it('ignores bad and out-of-range params', () => {
    expect(
      parseFilters({
        minPrice: 'abc',
        maxPrice: '-5',
        minRating: '9',
        thrift: '0',
      }),
    ).toEqual({
      minPrice: undefined,
      maxPrice: undefined,
      minRating: undefined,
      thrift: false,
    });
  });

  it('takes the first value of an array param', () => {
    expect(parseFilters({ minPrice: ['20', '30'] })).toEqual({
      minPrice: 20,
      maxPrice: undefined,
      minRating: undefined,
      thrift: false,
    });
  });

  it('returns empty filters for absent params', () => {
    expect(parseFilters({})).toEqual(EMPTY_FILTERS);
  });

  it('floors a fractional rating to a whole star', () => {
    expect(parseFilters({ minRating: '3.7' }).minRating).toBe(3);
  });
});

describe('serializeFilters', () => {
  it('serializes only active filters', () => {
    expect(
      serializeFilters({ minPrice: 10, maxPrice: 500, minRating: 4, thrift: true }),
    ).toEqual([
      { key: 'minPrice', value: '10' },
      { key: 'maxPrice', value: '500' },
      { key: 'minRating', value: '4' },
      { key: 'thrift', value: '1' },
    ]);
  });

  it('omits absent values and a false thrift', () => {
    expect(serializeFilters({ thrift: false })).toEqual([]);
  });
});

describe('applyFilters', () => {
  const products = [
    product({ id: 1, price: 100, thrift: false, ratings: [{ rating: 2 }] }),
    product({ id: 2, price: 300, thrift: true, ratings: [{ rating: 5 }] }),
    product({ id: 3, price: 500, thrift: false, ratings: [{ rating: 4 }] }),
  ];

  it('filters by price range (inclusive bounds)', () => {
    expect(
      applyFilters(products, { thrift: false, minPrice: 100, maxPrice: 100 }).map(
        (p) => p.id,
      ),
    ).toEqual([1]);
    expect(
      applyFilters(products, { thrift: false, minPrice: 200, maxPrice: 400 }).map(
        (p) => p.id,
      ),
    ).toEqual([2]);
  });

  it('filters by minimum average rating', () => {
    expect(
      applyFilters(products, { thrift: false, minRating: 4 }).map((p) => p.id),
    ).toEqual([2, 3]);
  });

  it('filters by thrift', () => {
    expect(applyFilters(products, { thrift: true }).map((p) => p.id)).toEqual([2]);
  });

  it('combines filters', () => {
    expect(
      applyFilters(products, {
        thrift: false,
        minPrice: 100,
        maxPrice: 400,
        minRating: 3,
      }).map((p) => p.id),
    ).toEqual([2]);
  });

  it('returns everything when no filters are active', () => {
    expect(applyFilters(products, EMPTY_FILTERS)).toHaveLength(3);
  });

  it('does not mutate the input array', () => {
    const copy = [...products];
    applyFilters(products, { thrift: true, minPrice: 10 });
    expect(products).toEqual(copy);
  });
});

describe('activeFilters / countActiveFilters', () => {
  it('lists and counts active filters with labels', () => {
    const filters = { minPrice: 10, minRating: 4, thrift: true };
    const active = activeFilters(filters);
    expect(active.map((f) => f.key)).toEqual(['minPrice', 'minRating', 'thrift']);
    expect(active.map((f) => f.label)).toEqual([
      'Min ₦10',
      '4★ & up',
      'Thrift',
    ]);
    expect(countActiveFilters(filters)).toBe(3);
  });

  it('is empty for the default filters', () => {
    expect(activeFilters(EMPTY_FILTERS)).toEqual([]);
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0);
  });
});

describe('URL round trip', () => {
  it('parse(serialize(filters)) restores the same filters', () => {
    const filters = { minPrice: 50, maxPrice: 900, minRating: 3, thrift: true };
    const raw: Record<string, string> = {};
    for (const { key, value } of serializeFilters(filters)) {
      raw[key] = value;
    }
    expect(parseFilters(raw)).toEqual(filters);
  });
});
