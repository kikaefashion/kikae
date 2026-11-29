import type { ReactNode } from 'react';
import {
  NetInfoStateType,
  useNetInfo,
  type NetInfoState,
} from '@react-native-community/netinfo';

import { clearSession, setSession } from '@/api/identity';
import {
  getUserOrdersEmpty,
  getUserOrdersServerError,
  getUserOrdersSuccess,
} from '@/test-utils/msw/orders';
import { server } from '@/test-utils/msw/server';
import { fireEvent, render, screen } from '@/test-utils/render';

import { OrdersScreen } from '../orders-screen';

jest.mock('@react-native-community/netinfo', () => {
  const actual = jest.requireActual('@react-native-community/netinfo');
  return { ...actual, useNetInfo: jest.fn() };
});

const mockUseNetInfo = useNetInfo as jest.MockedFunction<typeof useNetInfo>;

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = false;

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: {
      push: (href: unknown) => mockPush(href),
      back: jest.fn(),
      replace: (href: unknown) => mockReplace(href),
    },
    useCanGoBack: () => mockCanGoBack,
    Link: ({ children }: { children: ReactNode }) => children,
    Redirect: ({ href }: { href: unknown }) => (
      <Text>{`redirect:${String(href)}`}</Text>
    ),
  };
});

const online: NetInfoState = {
  type: NetInfoStateType.other,
  isConnected: true,
  isInternetReachable: true,
  details: { isConnectionExpensive: false },
};

describe('OrdersScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearSession();
    mockUseNetInfo.mockReturnValue(online);
  });

  it('renders a populated list (smoke)', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getUserOrdersSuccess);

    await render(<OrdersScreen />);

    expect(await screen.findByText('Order #426')).toBeOnTheScreen();
    expect(
      screen.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Order placed')).toBeOnTheScreen();
    expect(screen.getByText('₦40,000')).toBeOnTheScreen();
  });

  it('shows a skeleton while the user id is unresolved', async () => {
    setSession({ token: 't', userId: null });

    await render(<OrdersScreen />);

    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
    expect(screen.queryByText('No orders yet')).toBeNull();
  });

  it('shows an error state with Retry', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getUserOrdersServerError);

    await render(<OrdersScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
  });

  it('shows an empty state and a Home action', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getUserOrdersEmpty);

    await render(<OrdersScreen />);

    expect(await screen.findByText('No orders yet')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Browse Home' }));
    expect(mockPush).toHaveBeenCalledWith('/');
  });

  it('redirects a guest to login', async () => {
    await render(<OrdersScreen />);

    expect(
      screen.getByText('redirect:/login?redirectTo=%2Forders'),
    ).toBeOnTheScreen();
  });
});
