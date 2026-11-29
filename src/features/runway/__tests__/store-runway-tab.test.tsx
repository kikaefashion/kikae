import type { ReactNode } from 'react';

import { http, HttpResponse } from 'msw';

import { clearSession } from '@/api/identity';
import {
  API_URL,
  getStoreRunwayEmpty,
  storeRunwayRawData,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { render, screen } from '@/test-utils/render';

import { StoreRunwayTab } from '../store-runway-tab';

const pushedHrefs: string[] = [];

jest.mock('expo-router', () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => {
    pushedHrefs.push(href);
    return <>{children}</>;
  },
}));

describe('StoreRunwayTab', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    pushedHrefs.length = 0;
    clearSession();
  });

  it('requests with store_id only while the tab is active', async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      http.post(`${API_URL}/getBoomerangs`, async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json({
          status: true,
          message: 'ok',
          data: storeRunwayRawData,
        });
      }),
    );

    const { rerender } = await render(
      <StoreRunwayTab storeId="store-1" active={false} />,
    );
    await screen.findByText('No runway videos yet');
    expect(bodies).toHaveLength(0);

    await rerender(<StoreRunwayTab storeId="store-1" active />);
    expect(await screen.findByText('Bridal glam tutorial')).toBeOnTheScreen();
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toEqual({ store_id: 'store-1' });
  });

  it('renders rows with counts and a relative date', async () => {
    server.use(
      http.post(`${API_URL}/getBoomerangs`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: storeRunwayRawData,
        }),
      ),
    );

    await render(<StoreRunwayTab storeId="store-1" active />);

    expect(await screen.findByText('Bridal glam tutorial')).toBeOnTheScreen();
    expect(screen.getByText('12 likes')).toBeOnTheScreen();
    expect(screen.getByText('3 comments')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Runway video: Bridal glam tutorial' }),
    ).toBeOnTheScreen();
  });

  it('shows an empty state when the store has no videos', async () => {
    server.use(getStoreRunwayEmpty);
    await render(<StoreRunwayTab storeId="store-1" active />);

    expect(await screen.findByText('No runway videos yet')).toBeOnTheScreen();
  });

  it('opens the feed URL for the tapped row', async () => {
    server.use(
      http.post(`${API_URL}/getBoomerangs`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: storeRunwayRawData,
        }),
      ),
    );

    await render(<StoreRunwayTab storeId="store-1" active />);
    await screen.findByText('Bridal glam tutorial');

    expect(pushedHrefs).toContain('/runway?v=24&store=store-1');
  });
});
