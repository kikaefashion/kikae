import { http, HttpResponse } from 'msw';

import { clearSession, setSession } from '@/api/identity';
import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  followStoreAlreadyFollowing,
  followStoreSuccess,
  getStoreFollowersSuccess,
  getStoreNotFound,
  getStoreProductsSuccess,
  getStoreServerError,
  getStoresSuccess,
  getStoreSuccess,
} from '@/test-utils/msw/handlers';

import {
  fetchStore,
  fetchStoreFollowers,
  fetchStoreProducts,
  fetchStores,
  followStore,
  StoreDetailSchema,
  StoreSummarySchema,
  unfollowStore,
} from '../endpoints/stores';

describe('StoreSummarySchema', () => {
  it('keeps only the directory fields', () => {
    const parsed = StoreSummarySchema.parse({
      id: 'store-1',
      name: 'Dexha Fashion',
      primary_media: 'profile-pic/a.webp',
      logo: 'profile-pic/b.webp',
      email: 'owner@example.com',
      phone: '2348000000000',
      hash: 'hashed',
      balance: '999',
      user: { email: 'a@b.com', phone: '123' },
      subscriptions: [{ plan_id: 3 }],
    });

    expect(parsed).toEqual({
      id: 'store-1',
      name: 'Dexha Fashion',
      primary_media: 'profile-pic/a.webp',
      logo: 'profile-pic/b.webp',
    });
    expect(JSON.stringify(parsed)).not.toContain('owner@example.com');
    expect(JSON.stringify(parsed)).not.toContain('subscriptions');
  });
});

describe('StoreDetailSchema', () => {
  it('keeps contact fields but drops the rest of the private store data', () => {
    const parsed = StoreDetailSchema.parse({
      id: 'store-1',
      name: 'Dexha Fashion',
      logo: 'profile-pic/b.webp',
      primary_media: 'profile-pic/a.webp',
      description: 'Nice store',
      address: '12 Broad Street',
      phone: '234,8000000000',
      views: 12,
      user_id: 9,
      email: 'owner@example.com',
      hash: 'hashed',
      balance: '999',
      user: { email: 'a@b.com', phone: '123', code: 'OTP' },
      subscriptions: [{ plan_id: 3 }],
      videos: [],
      stories: [],
      availability: [],
    });

    expect(parsed.address).toBe('12 Broad Street');
    expect(parsed.phone).toBe('234,8000000000');
    const json = JSON.stringify(parsed);
    for (const key of ['email', 'hash', 'balance', 'subscriptions', 'code']) {
      expect(json).not.toContain(key);
    }
  });
});

describe('fetchStores', () => {
  it('returns the parsed directory', async () => {
    server.use(getStoresSuccess);
    const stores = await fetchStores();
    expect(stores).toHaveLength(2);
    expect(stores[0].name).toBe('Dexha Fashion');
    expect(stores[0]).not.toHaveProperty('email');
  });
});

describe('fetchStore', () => {
  it('returns the parsed store', async () => {
    server.use(getStoreSuccess);
    const store = await fetchStore('store-1');
    expect(store?.name).toBe('Dexha Fashion');
    expect(store?.address).toBe('12 Broad Street, Lagos Island');
  });

  it('returns null on 404', async () => {
    server.use(getStoreNotFound);
    await expect(fetchStore('missing')).resolves.toBeNull();
  });

  it('rethrows server errors', async () => {
    server.use(getStoreServerError);
    await expect(fetchStore('store-1')).rejects.toMatchObject({ kind: 'http' });
  });
});

describe('fetchStoreProducts', () => {
  it('returns the parsed products', async () => {
    server.use(getStoreProductsSuccess);
    const products = await fetchStoreProducts('store-1');
    expect(products[0].name).toBe('Black Printed Tribal Pattern Hoodie');
    expect(products[0].shop?.name).toBe('Dexha Fashion');
  });
});

describe('follow / unfollow', () => {
  afterEach(clearSession);

  it('follows and returns the updated follower list', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(followStoreSuccess);
    const followers = await followStore('store-1');
    expect(followers).toHaveLength(1);
    expect(String(followers[0].user_id)).toBe('7');
  });

  it('treats "already following" as idempotent success', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(followStoreAlreadyFollowing);
    const followers = await followStore('store-1');
    expect(followers).toHaveLength(1);
  });

  it('rejects other status:false responses', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(
      http.post(`${API_URL}/storeFollower`, () =>
        HttpResponse.json({ status: false, message: 'Something else failed' }),
      ),
    );
    await expect(followStore('store-1')).rejects.toMatchObject({ kind: 'api' });
  });

  it('unfollows and returns the updated (empty) list', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(
      http.post(`${API_URL}/deleteFollowing`, () =>
        HttpResponse.json({
          status: true,
          message: 'Successfully unfollowed store.',
          data: [],
        }),
      ),
    );
    await expect(unfollowStore('store-1')).resolves.toEqual([]);
  });
});

describe('fetchStoreFollowers', () => {
  it('returns the parsed followers', async () => {
    server.use(getStoreFollowersSuccess);
    const followers = await fetchStoreFollowers('store-1');
    expect(followers).toHaveLength(1);
    expect(String(followers[0].user_id)).toBe('7');
  });
});
