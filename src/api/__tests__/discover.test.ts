import { getSearchServerError, getSearchSuccess } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

import { fetchSearch, SearchDataSchema } from '../endpoints/search';

describe('SearchDataSchema', () => {
  it('strips private store-owner fields and coerces null lists to []', () => {
    const parsed = SearchDataSchema.parse({
      products: [
        {
          id: 243,
          name: 'Black Printed Tribal Pattern Hoodie',
          price: '20000',
          old_price: '27000',
          units: '5',
          thrift: 0,
          ratings: [{ rating: 4 }],
          media: [{ url: 'profile-pic/x.webp' }],
          shop: {
            id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
            name: 'Dexha Fashion',
            email: 'owner@example.com',
            phone: '2348000000000',
            code: 'OTP123',
            hash: 'hashed-password',
            balance: '999999',
            addresses: [{ city: 'Lagos' }],
          },
          likes: [{ user_id: 7, like: 1 }],
          product_subcategory_id: 10,
          product_type_id: 43,
          private_field: 'nope',
        },
      ],
      stores: [
        {
          id: 'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
          name: 'Dexha Fashion',
          logo: 'profile-pic/Hb.webp',
          email: 'owner@example.com',
          hash: 'hashed',
          balance: '999999',
          addresses: [{ city: 'Lagos' }],
        },
      ],
    });

    expect(parsed.products).toHaveLength(1);
    expect(parsed.stores).toHaveLength(1);
    expect(parsed.products[0].price).toBe(20000);
    expect(parsed.products[0].shop?.name).toBe('Dexha Fashion');
    expect(parsed.stores[0].logo).toBe('profile-pic/Hb.webp');

    // Private store-owner data and unknown keys never reach the parsed output.
    const json = JSON.stringify(parsed);
    for (const key of [
      'email',
      'phone',
      'code',
      'hash',
      'balance',
      'addresses',
      'private_field',
    ]) {
      expect(json).not.toContain(key);
    }
  });

  it('coerces null products/stores to empty arrays', () => {
    const parsed = SearchDataSchema.parse({ products: null, stores: null });
    expect(parsed.products).toEqual([]);
    expect(parsed.stores).toEqual([]);
  });
});

describe('fetchSearch', () => {
  it('returns parsed search data from the real endpoint', async () => {
    server.use(getSearchSuccess);
    const data = await fetchSearch({ q: 'hoodie' });
    expect(data.products[0].name).toBe('Black Printed Tribal Pattern Hoodie');
    expect(data.stores[0].name).toBe('Dexha Fashion');
  });

  it('treats a 500 as an http error', async () => {
    server.use(getSearchServerError);
    await expect(fetchSearch({ q: 'hoodie' })).rejects.toMatchObject({
      kind: 'http',
    });
  });

  it('fails for an unmocked request', async () => {
    // No /searchProducts handler is registered for this test, so the request
    // must fail rather than pass through to a real host.
    await expect(fetchSearch({ q: 'unmocked' })).rejects.toBeDefined();
  });
});
