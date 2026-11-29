import type { StoreProduct } from '@/api/endpoints/stores';

import {
  formatStorePhone,
  isFollowingStore,
  isMakeupService,
  splitStoreProducts,
  toCardProduct,
  toMakeupCardService,
} from '../selectors';

const product: StoreProduct = {
  id: 243,
  name: 'Hoodie',
  price: 20000,
  old_price: 27000,
  units: 5,
  thrift: false,
  ratings: [{ rating: 4 }],
  media: [{ url: 'profile-pic/x.webp' }],
  shop: { id: 'store-1', name: 'Dexha Fashion' },
  likes: [],
};

describe('isFollowingStore', () => {
  it('is true when the user id is in the follower list', () => {
    expect(
      isFollowingStore(
        [{ id: 1, store_id: 's', user_id: 7 }],
        7,
      ),
    ).toBe(true);
  });

  it('is false for guests and non-followers', () => {
    expect(
      isFollowingStore([{ id: 1, store_id: 's', user_id: 7 }], null),
    ).toBe(false);
    expect(
      isFollowingStore([{ id: 1, store_id: 's', user_id: 7 }], 8),
    ).toBe(false);
  });
});

describe('toCardProduct', () => {
  it('maps fields and resolves the media URL', () => {
    expect(toCardProduct(product)).toEqual({
      id: 243,
      name: 'Hoodie',
      storeName: 'Dexha Fashion',
      price: 20000,
      oldPrice: 27000,
      units: 5,
      thrift: false,
      ratings: [{ rating: 4 }],
      imageUrl: expect.stringContaining('profile-pic/x.webp'),
    });
  });

  it('falls back to an empty store name when shop is null', () => {
    expect(toCardProduct({ ...product, shop: null }).storeName).toBe('');
  });
});

describe('formatStorePhone', () => {
  it('normalizes the backend comma format', () => {
    expect(formatStorePhone('234,8000000000')).toBe('+2348000000000');
  });

  it('returns null for empty input', () => {
    expect(formatStorePhone(null)).toBeNull();
    expect(formatStorePhone('')).toBeNull();
  });

  it('falls back to the raw value when not normalizable', () => {
    expect(formatStorePhone('n/a')).toBe('n/a');
  });
});

describe('isMakeupService', () => {
  it('treats 1, "1" and true as makeup services', () => {
    expect(isMakeupService({ isMakeup: 1 })).toBe(true);
    expect(isMakeupService({ isMakeup: '1' })).toBe(true);
    expect(isMakeupService({ isMakeup: true })).toBe(true);
  });

  it('treats 0, "0", false, null and missing as products', () => {
    expect(isMakeupService({ isMakeup: 0 })).toBe(false);
    expect(isMakeupService({ isMakeup: '0' })).toBe(false);
    expect(isMakeupService({ isMakeup: false })).toBe(false);
    expect(isMakeupService({ isMakeup: null })).toBe(false);
    expect(isMakeupService({})).toBe(false);
  });
});

describe('splitStoreProducts', () => {
  it('splits one list into products and makeup', () => {
    const standard = product;
    const makeup = { ...product, id: 999, name: 'Glam', isMakeup: true };

    const result = splitStoreProducts([standard, makeup]);

    expect(result.products).toEqual([standard]);
    expect(result.makeup).toEqual([makeup]);
  });

  it('treats an empty list as two empty lists', () => {
    expect(splitStoreProducts([])).toEqual({ products: [], makeup: [] });
  });
});

describe('toMakeupCardService', () => {
  it('maps the service fields and resolves the first image', () => {
    expect(toMakeupCardService(product)).toEqual({
      id: 243,
      name: 'Hoodie',
      price: 20000,
      imageUrl: expect.stringContaining('profile-pic/x.webp'),
    });
  });
});
