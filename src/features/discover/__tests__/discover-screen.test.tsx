import type { ReactElement, ReactNode } from 'react';

import {
  NetInfoStateType,
  useNetInfo,
  type NetInfoState,
} from '@react-native-community/netinfo';
import { http, HttpResponse } from 'msw';
import { AccessibilityInfo, View } from 'react-native';

import { clearSession } from '@/api/identity';
import {
  API_URL,
  getCategoriesSuccess,
  getSearchEmpty,
  getSearchServerError,
  getSearchSuccess,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { fireEvent, render, screen } from '@/test-utils/render';

import { DiscoverScreen } from '../discover-screen';

type MockFlatListProps = {
  data?: readonly unknown[];
  renderItem: (info: { item: unknown; index: number }) => ReactElement | null;
  keyExtractor?: (item: unknown, index: number) => string;
  numColumns?: number;
  horizontal?: boolean;
  ListHeaderComponent?: ReactElement | null;
  ListFooterComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
};

function mockFlatList({
  data = [],
  renderItem,
  keyExtractor,
  numColumns,
  horizontal,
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
        <View
          style={
            horizontal
              ? { flexDirection: 'row' }
              : numColumns
                ? { flexDirection: 'row', flexWrap: 'wrap' }
                : undefined
          }
        >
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
  usePathname: () => '/discover',
  router: { push: (href: unknown) => mockPush(href) },
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest
  .spyOn(AccessibilityInfo, 'announceForAccessibility')
  .mockReturnValue(undefined);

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

describe('DiscoverScreen', () => {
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

  it('browses categories as a guest without signing in', async () => {
    server.use(getCategoriesSuccess);
    await render(<DiscoverScreen />);

    expect(
      await screen.findByRole('header', { name: 'Browse categories' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Browse Fashion' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Browse Beauty' })).toBeOnTheScreen();
    expect(mockPush).not.toHaveBeenCalledWith(expect.stringContaining('/login'));
  });

  it('shows search results with products and stores', async () => {
    server.use(getSearchSuccess);
    mockParams = { q: 'hoodie' };
    await render(<DiscoverScreen />);

    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.getByText('White linen shirt')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Store: Dexha Fashion' }),
    ).toBeOnTheScreen();
  });

  it('excludes makeup services from the browse grid', async () => {
    server.use(getCategoriesSuccess, getSearchSuccess);
    mockParams = { category: '1' };
    await render(<DiscoverScreen />);

    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Glam bridal makeup')).toBeNull();
  });

  it('keeps makeup services in search results as a service card (no heart)', async () => {
    server.use(getSearchSuccess);
    mockParams = { q: 'hoodie' };
    await render(<DiscoverScreen />);

    expect(await screen.findByText('Glam bridal makeup')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Add to wishlist' })).toHaveLength(
      2,
    );
  });

  it('shows an error state with Retry', async () => {
    server.use(getSearchServerError);
    mockParams = { q: 'hoodie' };
    await render(<DiscoverScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
  });

  it('shows a clear-search empty state', async () => {
    server.use(getSearchEmpty);
    mockParams = { q: 'hoodie' };
    await render(<DiscoverScreen />);

    expect(
      await screen.findByText('No results for "hoodie"'),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Clear search' }),
    ).toBeOnTheScreen();
  });

  it('opens a category result from the Home categoryId param', async () => {
    server.use(getCategoriesSuccess, getSearchSuccess);
    mockParams = { categoryId: '1' };
    await render(<DiscoverScreen />);

    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Fashion' })).toBeOnTheScreen();
  });

  it('restores drill-down state from URL params (refresh round-trip)', async () => {
    server.use(getCategoriesSuccess, getSearchSuccess);
    mockParams = { category: '1', sub: '11' };
    await render(<DiscoverScreen />);

    expect(await screen.findByRole('header', { name: 'Men' })).toBeOnTheScreen();
    expect(screen.getByText('White linen shirt')).toBeOnTheScreen();
    expect(screen.queryByText('Black Printed Tribal Pattern Hoodie')).toBeNull();
    expect(screen.getByRole('link', { name: 'Shirts' })).toBeOnTheScreen();
  });

  it('keys categories by id when names repeat', async () => {
    server.use(
      http.get(`${API_URL}/v2/categories`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: [
            { id: 1, name: 'Fashion', description: null, subcategories: [] },
            { id: 2, name: 'Fashion', description: null, subcategories: [] },
          ],
        }),
      ),
    );
    await render(<DiscoverScreen />);

    expect(
      await screen.findAllByRole('link', { name: 'Browse Fashion' }),
    ).toHaveLength(2);
  });

  it('changes sort via the URL without refetching', async () => {
    server.use(getSearchSuccess);
    mockParams = { q: 'hoodie' };
    await render(<DiscoverScreen />);
    await screen.findAllByText('Black Printed Tribal Pattern Hoodie');

    const requestsBefore = requestedUrls.filter((url) =>
      url.includes('/searchProducts'),
    ).length;
    mockPush.mockClear();

    await fireEvent.press(screen.getByRole('button', { name: 'Sort' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Price: low to high' }));

    expect(mockPush).toHaveBeenCalledWith('/discover?q=hoodie&sort=price_low');
    expect(
      requestedUrls.filter((url) => url.includes('/searchProducts')).length,
    ).toBe(requestsBefore);
  });

  it('applies filters client-side and shows the count and active chips', async () => {
    server.use(getSearchSuccess);
    mockParams = { q: 'hoodie', minPrice: '10000' };
    await render(<DiscoverScreen />);

    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('White linen shirt')).toBeNull();
    expect(screen.getByText('2 results')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Filters, 1 active' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Min ₦10,000' }),
    ).toBeOnTheScreen();
  });

  it('removes a filter from its chip without refetching', async () => {
    server.use(getSearchSuccess);
    mockParams = { q: 'hoodie', minPrice: '5000', thrift: '1' };
    await render(<DiscoverScreen />);
    await screen.findByText('White linen shirt');

    mockPush.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: 'Min ₦5,000' }));

    expect(mockPush).toHaveBeenCalledWith('/discover?q=hoodie&thrift=1');
  });

  it('does not refetch when a filter is applied', async () => {
    server.use(getSearchSuccess);
    mockParams = { q: 'hoodie' };
    await render(<DiscoverScreen />);
    await screen.findAllByText('Black Printed Tribal Pattern Hoodie');

    const requestsBefore = requestedUrls.filter((url) =>
      url.includes('/searchProducts'),
    ).length;

    await fireEvent.press(screen.getByRole('button', { name: 'Filters' }));
    await fireEvent.changeText(screen.getByLabelText('Minimum'), '10000');
    mockPush.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));

    expect(mockPush).toHaveBeenCalledWith('/discover?q=hoodie&minPrice=10000');
    expect(
      requestedUrls.filter((url) => url.includes('/searchProducts')).length,
    ).toBe(requestsBefore);
  });
});
