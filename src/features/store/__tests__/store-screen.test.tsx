import type { ReactElement, ReactNode } from 'react';

import {
  NetInfoStateType,
  useNetInfo,
  type NetInfoState,
} from '@react-native-community/netinfo';
import { http, HttpResponse } from 'msw';
import { View } from 'react-native';

import { clearSession } from '@/api/identity';
import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  getStoreFollowersSuccess,
  getStoreLikesSuccess,
  getStoreNotFound,
  getStoreProductsSuccess,
  getStoreRunwaySuccess,
  getStoreServerError,
  getStoreSuccess,
  storeProducts,
} from '@/test-utils/msw/handlers';
import { fireEvent, render, screen } from '@/test-utils/render';

import { StoreScreen } from '../store-screen';

type MockFlatListProps = {
  data?: readonly unknown[];
  renderItem: (info: { item: unknown; index: number }) => ReactElement | null;
  keyExtractor?: (item: unknown, index: number) => string;
  numColumns?: number;
  ListHeaderComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
};

function mockFlatList({
  data = [],
  renderItem,
  keyExtractor,
  numColumns,
  ListHeaderComponent,
  ListEmptyComponent,
}: MockFlatListProps) {
  return (
    <View>
      {ListHeaderComponent}
      {data.length > 0 ? (
        <View
          style={
            numColumns ? { flexDirection: 'row', flexWrap: 'wrap' } : undefined
          }
        >
          {data.map((item, index) => (
            <View key={keyExtractor ? keyExtractor(item, index) : index}>
              {renderItem({ item, index })}
            </View>
          ))}
        </View>
      ) : ListEmptyComponent ? (
        ListEmptyComponent
      ) : null}
    </View>
  );
}

jest.mock('react-native/Libraries/Lists/FlatList', () => ({
  __esModule: true,
  default: mockFlatList,
}));

jest.mock('@react-native-community/netinfo', () => {
  const actual = jest.requireActual('@react-native-community/netinfo');
  return { ...actual, useNetInfo: jest.fn() };
});

const mockUseNetInfo = useNetInfo as jest.MockedFunction<typeof useNetInfo>;

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockUseLocalSearchParams = jest.fn<{ id?: string; tab?: string }, []>(() => ({
  id: 'store-1',
}));
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockUseLocalSearchParams(),
  usePathname: () => '/store/store-1',
  useCanGoBack: () => false,
  router: {
    push: (href: unknown) => mockPush(href),
    back: jest.fn(),
    replace: (href: unknown) => mockReplace(href),
  },
  Link: ({ children }: { children: ReactNode }) => children,
}));

const online: NetInfoState = {
  type: NetInfoStateType.other,
  isConnected: true,
  isInternetReachable: true,
  details: { isConnectionExpensive: false },
};

const storeHandlers = [
  getStoreSuccess,
  getStoreProductsSuccess,
  getStoreFollowersSuccess,
  getStoreLikesSuccess,
];

describe('StoreScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearSession();
    mockUseNetInfo.mockReturnValue(online);
    mockUseLocalSearchParams.mockReturnValue({ id: 'store-1' });
  });

  it('renders the storefront with stats, contact and products', async () => {
    server.use(...storeHandlers);
    await render(<StoreScreen />);

    expect(
      await screen.findByText('Trendy streetwear and made-in-Nigeria pieces.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('12 Broad Street, Lagos Island')).toBeOnTheScreen();
    expect(screen.getByText('+2348000000000')).toBeOnTheScreen();
    expect(screen.getByText('Wishes')).toBeOnTheScreen();
    expect(screen.getByText('Views')).toBeOnTheScreen();
    expect(screen.getByText('Followers')).toBeOnTheScreen();
    expect(
      screen.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
  });

  it('renders the loading skeleton', async () => {
    server.use(
      http.get(`${API_URL}/store/get/:id`, () => new Promise(() => {})),
      getStoreProductsSuccess,
      getStoreFollowersSuccess,
      getStoreLikesSuccess,
    );
    await render(<StoreScreen />);

    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
  });

  it('renders the error state', async () => {
    server.use(getStoreServerError, ...storeHandlers);
    await render(<StoreScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
  });

  it('renders the unavailable state when the store is missing', async () => {
    server.use(getStoreNotFound, getStoreProductsSuccess, getStoreFollowersSuccess, getStoreLikesSuccess);
    await render(<StoreScreen />);

    expect(await screen.findByText('Store unavailable')).toBeOnTheScreen();
  });

  it('redirects a guest to login when they tap Follow', async () => {
    server.use(...storeHandlers);
    await render(<StoreScreen />);
    await screen.findByText('Trendy streetwear and made-in-Nigeria pieces.');

    fireEvent.press(screen.getByRole('button', { name: 'Follow' }));

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining('/login'),
    );
  });

  it('shows products on the default Products tab and hides services', async () => {
    server.use(...storeHandlers);
    await render(<StoreScreen />);

    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Products' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Makeup' })).toBeOnTheScreen();
    expect(screen.queryByText('Glam bridal makeup')).toBeNull();
  });

  it('shows only services on the Makeup tab', async () => {
    mockUseLocalSearchParams.mockReturnValue({ id: 'store-1', tab: 'makeup' });
    server.use(...storeHandlers);
    await render(<StoreScreen />);

    expect(await screen.findByText('Glam bridal makeup')).toBeOnTheScreen();
    expect(
      screen.queryByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeNull();
  });

  it('does not refetch products when switching tabs', async () => {
    let calls = 0;
    server.use(
      http.post(`${API_URL}/getStoreProducts`, () => {
        calls += 1;
        return HttpResponse.json({
          status: true,
          message: 'ok',
          data: storeProducts,
        });
      }),
      getStoreSuccess,
      getStoreFollowersSuccess,
      getStoreLikesSuccess,
    );
    await render(<StoreScreen />);
    await screen.findByText('Black Printed Tribal Pattern Hoodie');

    fireEvent.press(screen.getByRole('tab', { name: 'Makeup' }));

    expect(mockReplace).toHaveBeenCalledWith('/store/store-1?tab=makeup');
    expect(calls).toBe(1);
  });

  it('shows the store runway tab with the flag on and renders video rows', async () => {
    mockUseLocalSearchParams.mockReturnValue({ id: 'store-1', tab: 'runway' });
    server.use(...storeHandlers, getStoreRunwaySuccess);
    await render(<StoreScreen />);

    await screen.findByText('Trendy streetwear and made-in-Nigeria pieces.');
    expect(screen.getByRole('tab', { name: 'Runway' })).toBeOnTheScreen();
    expect(await screen.findByText('Bridal glam tutorial')).toBeOnTheScreen();
  });
});
