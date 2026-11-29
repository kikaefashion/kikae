import type { ReactElement, ReactNode } from 'react';

import {
  NetInfoStateType,
  useNetInfo,
  type NetInfoState,
} from '@react-native-community/netinfo';
import { AccessibilityInfo, View } from 'react-native';

import { clearSession } from '@/api/identity';
import {
  getCategoriesSuccess,
  getImageSearchSuccess,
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

let mockParams: Record<string, string | string[] | undefined> = {};
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  usePathname: () => '/discover',
  router: { push: (href: unknown) => mockPush(href) },
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestMediaLibraryPermissionsAsync: jest
    .fn()
    .mockResolvedValue({ granted: true }),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [
      {
        uri: 'file:///tmp/pick.jpg',
        width: 2000,
        height: 1500,
        mimeType: 'image/jpeg',
        fileSize: 1_000_000,
        fileName: 'pick.jpg',
      },
    ],
  }),
}));

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn().mockResolvedValue({
    uri: 'file:///tmp/out.jpg',
    width: 1024,
    height: 768,
  }),
  SaveFormat: { JPEG: 'jpeg' },
}));

jest.mock('expo-file-system', () => ({
  File: class {
    info() {
      return { exists: true, size: 12345 };
    }
    get exists() {
      return true;
    }
    delete() {}
  },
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

describe('Discover photo search (smoke)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    mockUseNetInfo.mockReturnValue(online);
  });

  afterEach(() => {
    clearSession();
  });

  it('picks a photo, shows the results header and clears back to browse', async () => {
    server.use(getCategoriesSuccess, getImageSearchSuccess);
    await render(<DiscoverScreen />);

    // Starts in browse mode.
    expect(
      await screen.findByRole('header', { name: 'Browse categories' }),
    ).toBeOnTheScreen();

    // Open the sheet, then choose from the library.
    await fireEvent.press(screen.getByRole('button', { name: 'Search by photo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Choose from library' }));

    // Upload resolves via the typed MSW handler; results render under the header.
    expect(
      await screen.findByRole('header', { name: 'Similar to your photo' }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();

    // Clear restores normal Discover (browse).
    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }));
    expect(
      await screen.findByRole('header', { name: 'Browse categories' }),
    ).toBeOnTheScreen();

    // Image-search state is in memory only — the photo uri/name never
    // reaches the URL (the SearchBar's own debounce may push "/discover").
    const pushed = mockPush.mock.calls.map((call) => String(call[0])).join(' ');
    expect(pushed).not.toContain('file://');
    expect(pushed).not.toContain('pick.jpg');
    expect(pushed).not.toContain('search.jpg');
  });
});
