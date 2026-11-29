import type { ReactElement } from 'react';

import {
  NetInfoStateType,
  useNetInfo,
  type NetInfoState,
} from '@react-native-community/netinfo';
import { http } from 'msw';
import { View } from 'react-native';

import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  getStoresEmpty,
  getStoresServerError,
  getStoresSuccess,
} from '@/test-utils/msw/handlers';
import { render, screen } from '@/test-utils/render';

import { StoresScreen } from '../stores-screen';

type MockFlatListProps = {
  data?: readonly unknown[];
  renderItem: (info: { item: unknown; index: number }) => ReactElement | null;
  keyExtractor?: (item: unknown, index: number) => string;
  numColumns?: number;
};

function mockFlatList({
  data = [],
  renderItem,
  keyExtractor,
  numColumns,
}: MockFlatListProps) {
  return (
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

jest.mock('expo-router', () => ({
  useCanGoBack: () => false,
  router: { back: jest.fn(), replace: jest.fn() },
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

const online: NetInfoState = {
  type: NetInfoStateType.other,
  isConnected: true,
  isInternetReachable: true,
  details: { isConnectionExpensive: false },
};

describe('StoresScreen', () => {
  beforeEach(() => {
    mockUseNetInfo.mockReturnValue(online);
  });

  it('renders the directory grid', async () => {
    server.use(getStoresSuccess);
    await render(<StoresScreen />);

    expect(await screen.findByText('Dexha Fashion')).toBeOnTheScreen();
    expect(screen.getByText('Kiki Lagos')).toBeOnTheScreen();
  });

  it('renders the loading skeleton', async () => {
    server.use(
      http.get(`${API_URL}/getStores`, () => new Promise(() => {})),
    );
    await render(<StoresScreen />);

    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
  });

  it('renders the empty state', async () => {
    server.use(getStoresEmpty);
    await render(<StoresScreen />);

    expect(await screen.findByText('No stores yet')).toBeOnTheScreen();
  });

  it('renders the error state', async () => {
    server.use(getStoresServerError);
    await render(<StoresScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
  });
});
