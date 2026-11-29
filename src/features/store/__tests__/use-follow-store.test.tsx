import { http, HttpResponse } from 'msw';

import { clearSession, setSession } from '@/api/identity';
import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  followStoreSuccess,
  storeFollowers,
  unfollowStoreSuccess,
} from '@/test-utils/msw/handlers';
import { renderHook, waitFor } from '@/test-utils/render';

import { useFollowStore } from '../use-follow-store';

afterEach(() => {
  clearSession();
});

describe('useFollowStore', () => {
  it('follows when not already following', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(followStoreSuccess);

    const { result } = await renderHook(() =>
      useFollowStore('store-1', 7, false),
    );
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(storeFollowers);
  });

  it('unfollows when already following', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(unfollowStoreSuccess);

    const { result } = await renderHook(() =>
      useFollowStore('store-1', 7, true),
    );
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });

  it('settles on error', async () => {
    setSession({ token: 't', userId: 7 });
    server.use(
      http.post(`${API_URL}/storeFollower`, () =>
        HttpResponse.json({ status: false, message: 'failed' }),
      ),
    );

    const { result } = await renderHook(() =>
      useFollowStore('store-1', 7, false),
    );
    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
