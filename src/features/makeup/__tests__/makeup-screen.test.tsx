import type { ReactElement, ReactNode } from 'react';

import {
  NetInfoStateType,
  useNetInfo,
  type NetInfoState,
} from '@react-native-community/netinfo';
import { http, HttpResponse } from 'msw';
import { View } from 'react-native';

import { clearSession } from '@/api/identity';
import {
  API_URL,
  getProductsEmpty,
  getProductsServerError,
  getProductsSuccess,
  productsRawData,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { render, screen } from '@/test-utils/render';

import { MakeupScreen } from '../makeup-screen';

type MockFlatListProps = {
  data?: readonly unknown[];
  renderItem: (info: { item: unknown; index: number }) => ReactElement | null;
  keyExtractor?: (item: unknown, index: number) => string;
  numColumns?: number;
  ListHeaderComponent?: ReactElement | null;
  ListFooterComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
};

function mockFlatList({
  data = [],
  renderItem,
  keyExtractor,
  numColumns,
  ListHeaderComponent,
  ListFooterComponent,
  ListEmptyComponent,
}: MockFlatListProps) {
  const items = data.map((item, index) => (
    <View key={keyExtractor ? keyExtractor(item, index) : index}>
      {renderItem({ item, index })}
    </View>
  ));
  return (
    <View>
      {ListHeaderComponent}
      {items.length > 0 ? (
        <View style={numColumns ? { flexDirection: 'row', flexWrap: 'wrap' } : undefined}>
          {items}
        </View>
      ) : ListEmptyComponent ? (
        ListEmptyComponent
      ) : null}
      {ListFooterComponent}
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
let mockParams: Record<string, string | string[] | undefined> = {};
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  router: { push: (href: unknown) => mockPush(href) },
  Link: ({ children }: { children: ReactNode }) => children,
}));

const online: NetInfoState = {
  type: NetInfoStateType.other,
  isConnected: true,
  isInternetReachable: true,
  details: { isConnectionExpensive: false },
};

const requestedUrls: string[] = [];

function trackRequests() {
  const listener = ({ request }: { request: Request }) =>
    requestedUrls.push(request.url);
  server.events.on('request:start', listener);
  return () => server.events.removeListener('request:start', listener);
}

describe('MakeupScreen', () => {
  let untrack: () => void;

  beforeEach(() => {
    jest.clearAllMocks();
    requestedUrls.length = 0;
    mockParams = {};
    mockUseNetInfo.mockReturnValue(online);
    untrack = trackRequests();
  });

  afterEach(() => {
    untrack();
    clearSession();
  });

  it('lists approved services only and shares the products cache (one request)', async () => {
    server.use(getProductsSuccess);
    await render(<MakeupScreen />);

    expect(await screen.findByText('Glam bridal makeup')).toBeOnTheScreen();
    expect(screen.getByText('Studio glam package')).toBeOnTheScreen();
    expect(screen.getByText('Home bridal look')).toBeOnTheScreen();
    expect(
      screen.queryByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeNull();
    expect(screen.getByText('3 services')).toBeOnTheScreen();

    expect(
      requestedUrls.filter((url) => url.includes('/getProducts')),
    ).toHaveLength(1);
  });

  it('narrows the list from a URL filter', async () => {
    server.use(getProductsSuccess);
    mockParams = { minPrice: '20000' };
    await render(<MakeupScreen />);

    expect(await screen.findByText('Glam bridal makeup')).toBeOnTheScreen();
    expect(screen.queryByText('Home bridal look')).toBeNull();
    expect(screen.getByText('2 services')).toBeOnTheScreen();
  });

  it('shows an empty state when there are no services', async () => {
    server.use(getProductsEmpty);
    await render(<MakeupScreen />);

    expect(await screen.findByText('No makeup services yet')).toBeOnTheScreen();
  });

  it('shows an error state with Retry', async () => {
    server.use(getProductsServerError);
    await render(<MakeupScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
  });

  it('shows skeletons while loading', async () => {
    server.use(
      http.post(`${API_URL}/getProducts`, () => new Promise(() => {})),
    );
    await render(<MakeupScreen />);

    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
  });

  it('parses only valid URL params (bad price ignored)', async () => {
    server.use(
      http.post(`${API_URL}/getProducts`, () =>
        HttpResponse.json({ status: true, message: 'ok', data: productsRawData }),
      ),
    );
    mockParams = { minPrice: 'not-a-number' };
    await render(<MakeupScreen />);

    expect(await screen.findByText('Glam bridal makeup')).toBeOnTheScreen();
    expect(screen.getByText('3 services')).toBeOnTheScreen();
  });
});
