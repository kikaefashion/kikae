import { http, HttpResponse, delay } from 'msw';

import { API_URL, searchData } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { renderHook, waitFor } from '@/test-utils/render';

import type { SearchParams } from '../endpoints/search';
import { useSearch } from '../queries/use-search';

const envelope = (data: unknown) =>
  HttpResponse.json({ status: true, message: 'Search results', data });

const product = (id: number, name: string) => ({
  id,
  name,
  price: 1000,
  old_price: null,
  units: 1,
  thrift: false,
  ratings: [],
  media: [],
  shop: { id: 's1', name: 'Shop' },
  likes: [],
});

describe('useSearch', () => {
  it('does not fetch when the query is shorter than 2 characters', async () => {
    const requested: string[] = [];
    const listener = ({ request }: { request: Request }) =>
      requested.push(request.url);
    server.events.on('request:start', listener);
    server.use(
      http.post(`${API_URL}/searchProducts`, () => envelope(searchData)),
    );

    const { result } = await renderHook(() => useSearch({ q: 'a' }));
    await waitFor(() => expect(result.current.fetchStatus).toBe('idle'));
    expect(result.current.data).toBeUndefined();
    expect(
      requested.filter((url) => url.includes('/searchProducts')),
    ).toHaveLength(0);

    server.events.removeListener('request:start', listener);
  });

  it('fetches once the query reaches 2 characters', async () => {
    server.use(
      http.post(`${API_URL}/searchProducts`, () => envelope(searchData)),
    );
    const { result } = await renderHook(() => useSearch({ q: 'ho' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.products[0].name).toBe(
      'Black Printed Tribal Pattern Hoodie',
    );
  });

  it('fetches for a category without a query', async () => {
    server.use(
      http.post(`${API_URL}/searchProducts`, () => envelope(searchData)),
    );
    const { result } = await renderHook(() => useSearch({ category: '1' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.products).toHaveLength(3);
  });

  it('a stale response never overwrites a newer one', async () => {
    server.use(
      http.post(`${API_URL}/searchProducts`, async ({ request }) => {
        const body = (await request.json()) as { name?: string };
        if (body.name === 'old') {
          await delay(200);
          return envelope({ products: [product(1, 'OLD')], stores: [] });
        }
        return envelope({ products: [product(2, 'NEW')], stores: [] });
      }),
    );

    const { result, rerender } = await renderHook(
      (props: SearchParams) => useSearch(props),
      { initialProps: { q: 'old' } },
    );

    // Immediately move to the newer query (fast) before the slow one resolves.
    rerender({ q: 'new' });
    await waitFor(() =>
      expect(result.current.data?.products[0].name).toBe('NEW'),
    );

    // Let the stale "old" response resolve; it must not overwrite "new".
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(result.current.data?.products[0].name).toBe('NEW');
  });
});
