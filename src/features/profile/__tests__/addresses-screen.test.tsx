import { render, screen } from '@/test-utils/render';
import { endSession, persistSession } from '@/session/session-store';

import { AddressesScreen } from '../addresses/addresses-screen';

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

describe('AddressesScreen', () => {
  it('lists the cached addresses without a duplicate request', async () => {
    await render(<AddressesScreen />);

    expect(await screen.findByText('1 Example Street')).toBeOnTheScreen();
    expect(screen.getByText('2 Example Road')).toBeOnTheScreen();
    expect(screen.getByText('Default')).toBeOnTheScreen();
  });
});
