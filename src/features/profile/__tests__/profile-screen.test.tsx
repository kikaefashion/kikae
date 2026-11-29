import { http, HttpResponse } from 'msw';

import { render, screen } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import { API_URL, currentUser } from '@/test-utils/msw/handlers';
import { endSession, persistSession } from '@/session/session-store';

import { ProfileScreen } from '../profile-screen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/session/token-storage', () => ({
  tokenStorage: {
    getToken: jest.fn().mockResolvedValue(null),
    setToken: jest.fn().mockResolvedValue(undefined),
    removeToken: jest.fn().mockResolvedValue(undefined),
    getUserId: jest.fn().mockResolvedValue(null),
    setUserId: jest.fn().mockResolvedValue(undefined),
    removeUserId: jest.fn().mockResolvedValue(undefined),
  },
}));

beforeEach(async () => {
  jest.clearAllMocks();
  await endSession();
});

describe('ProfileScreen', () => {
  it('shows the sign-in card and public links when signed out', async () => {
    await render(<ProfileScreen />);

    expect(screen.getByText("You're not signed in")).toBeOnTheScreen();
    expect(screen.getByText('Log in')).toBeOnTheScreen();
    expect(screen.getByText('Create account')).toBeOnTheScreen();
    expect(screen.getByText('Fashion news')).toBeOnTheScreen();
    expect(screen.getByText('Help & support')).toBeOnTheScreen();
    expect(screen.getByText('Settings')).toBeOnTheScreen();
  });

  it('shows the signed-in header and links', async () => {
    await persistSession({ token: 't', userId: 1 });
    server.use(
      http.post(`${API_URL}/currentUser`, () =>
        HttpResponse.json({ status: true, message: 'ok', data: currentUser }),
      ),
    );

    await render(<ProfileScreen />);

    expect(await screen.findByText('Ada Okafor')).toBeOnTheScreen();
    expect(screen.getByText('ada@example.com')).toBeOnTheScreen();
    expect(screen.getByText('My orders')).toBeOnTheScreen();
    expect(screen.getByText('Addresses')).toBeOnTheScreen();
    expect(screen.getByText('Account details')).toBeOnTheScreen();
    expect(screen.getByText('Log out')).toBeOnTheScreen();
  });

  it('hides the wishlist row behind wishlistEnabled', async () => {
    await persistSession({ token: 't', userId: 1 });

    await render(<ProfileScreen />);
    await screen.findByText('Ada Okafor');

    expect(screen.queryByText('Wishlist')).not.toBeOnTheScreen();
  });

  it('shows "My store" only when usertype.store_id exists', async () => {
    await persistSession({ token: 't', userId: 1 });
    server.use(
      http.post(`${API_URL}/currentUser`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: {
            ...currentUser,
            usertype: { id: 2, name: 'Vendor', store_id: 'store-1' },
          },
        }),
      ),
    );

    await render(<ProfileScreen />);
    expect(await screen.findByText('My store')).toBeOnTheScreen();
  });

  it('hides "My store" for customers without a store', async () => {
    await persistSession({ token: 't', userId: 1 });
    await render(<ProfileScreen />);
    await screen.findByText('Ada Okafor');

    expect(screen.queryByText('My store')).not.toBeOnTheScreen();
  });
});
