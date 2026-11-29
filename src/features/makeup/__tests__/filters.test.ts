import type { ProductListItem } from '@/api/endpoints/products';

import {
  applyMakeupFilters,
  parseMakeupFilters,
  resolveStateName,
  serializeMakeupFilters,
  sortMakeupServices,
  type MakeupFilters,
} from '../filters';

function service(overrides: Partial<ProductListItem> = {}): ProductListItem {
  return {
    id: 244,
    name: 'Glam bridal makeup',
    price: 25000,
    status: 'approved',
    isMakeup: true,
    media: [{ url: 'profile-pic/makeup.webp' }],
    offer: 'both',
    coverages: [{ area: 'Ugbowo' }, { area: 'Ikoyi' }],
    state: { name: 'Edo' },
    shop: { id: 'store-1', name: 'Dexha Fashion', state: { name: 'Edo' } },
    ...overrides,
  };
}

const services: ProductListItem[] = [
  service(),
  service({
    id: 245,
    name: 'Studio glam package',
    price: 40000,
    offer: 'studio',
    coverages: [{ area: 'Lekki' }],
    state: { name: 'Lagos' },
    shop: { id: 'store-2', name: 'Kiki Lagos', state: { name: 'Lagos' } },
  }),
  service({
    id: 246,
    name: 'Home bridal look',
    price: 15000,
    offer: 'home',
    coverages: [{ area: 'Ugbowo' }],
    state: null,
  }),
];

const ids = (list: readonly ProductListItem[]) => list.map((p) => p.id);

describe('applyMakeupFilters', () => {
  it('filters by state (product state and shop state fallback, case-insensitive)', () => {
    expect(ids(applyMakeupFilters(services, { state: 'Edo' }))).toEqual([
      244, 246,
    ]);
    expect(ids(applyMakeupFilters(services, { state: 'edo' }))).toEqual([
      244, 246,
    ]);
    expect(ids(applyMakeupFilters(services, { state: 'Lagos' }))).toEqual([
      245,
    ]);
  });

  it('filters by coverage area', () => {
    expect(ids(applyMakeupFilters(services, { area: 'Ugbowo' }))).toEqual([
      244, 246,
    ]);
    expect(ids(applyMakeupFilters(services, { area: 'Lekki' }))).toEqual([
      245,
    ]);
  });

  it('filters by service type (home matches both, studio matches both)', () => {
    expect(ids(applyMakeupFilters(services, { offer: 'home' }))).toEqual([
      244, 246,
    ]);
    expect(ids(applyMakeupFilters(services, { offer: 'studio' }))).toEqual([
      244, 245,
    ]);
  });

  it('filters by price range', () => {
    expect(ids(applyMakeupFilters(services, { minPrice: 20000 }))).toEqual([
      244, 245,
    ]);
    expect(ids(applyMakeupFilters(services, { maxPrice: 20000 }))).toEqual([
      246,
    ]);
  });

  it('combines filters', () => {
    expect(
      ids(applyMakeupFilters(services, { state: 'Edo', minPrice: 20000 })),
    ).toEqual([244]);
  });
});

describe('parseMakeupFilters', () => {
  it('ignores bad or out-of-range params', () => {
    expect(parseMakeupFilters({ minPrice: '-5', offer: 'bogus' })).toEqual({});
    expect(parseMakeupFilters({ minPrice: 'abc', maxPrice: '12' })).toEqual({
      maxPrice: 12,
    });
  });

  it('parses valid params and trims state/area', () => {
    expect(
      parseMakeupFilters({ state: ' Edo ', offer: 'home', maxPrice: '40000' }),
    ).toEqual({ state: 'Edo', offer: 'home', maxPrice: 40000 });
  });
});

describe('resolveStateName', () => {
  it('falls back to the shop state when the product state is null', () => {
    expect(resolveStateName(services[2])).toBe('Edo');
    expect(resolveStateName(services[0])).toBe('Edo');
  });
});

describe('sortMakeupServices', () => {
  it('sorts newest first (id desc)', () => {
    expect(ids(sortMakeupServices(services))).toEqual([246, 245, 244]);
  });
});

describe('serializeMakeupFilters (URL round trip)', () => {
  it('round-trips active filters and drops defaults', () => {
    const filters: MakeupFilters = {
      state: 'Edo',
      minPrice: 20000,
      offer: 'home',
    };
    const entries = Object.fromEntries(
      serializeMakeupFilters(filters).map(({ key, value }) => [key, value]),
    );
    expect(parseMakeupFilters(entries)).toEqual(filters);
    expect(serializeMakeupFilters({})).toEqual([]);
  });
});
