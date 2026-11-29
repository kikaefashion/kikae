import { render, screen } from '@/test-utils/render';
import { endSession, persistSession } from '@/session/session-store';

import { WishlistScreen } from '../wishlist/wishlist-screen';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useCanGoBack: () => false,
  Redirect: () => null,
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
  await persistSession({ token: 't', userId: 1 });
});

describe('WishlistScreen', () => {
  it('shows the empty state (no liked-products endpoint yet)', async () => {
    await render(<WishlistScreen />);

    expect(screen.getByText('Nothing saved yet')).toBeOnTheScreen();
    expect(screen.getByText('Home')).toBeOnTheScreen();
  });
});
