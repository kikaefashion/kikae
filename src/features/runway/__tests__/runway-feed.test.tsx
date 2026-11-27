import type { ReactNode } from 'react';

import { clearSession } from '@/api/identity';
import { getRunwaySuccess, getStoresSuccess } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { RunwayFeed } from '../runway-feed';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ v: undefined, store: undefined }),
  useRouter: () => ({ push: mockPush }),
  Link: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({
    type: 'wifi',
    isConnected: true,
    isInternetReachable: true,
  }),
}));

describe('RunwayFeed', () => {
  it('renders the feed and a guest like reaches /login with redirectTo', async () => {
    server.use(getRunwaySuccess, getStoresSuccess);
    clearSession(); // guest (signedOut)
    await render(<RunwayFeed />);

    const container = await screen.findByLabelText('Runway feed');
    await fireEvent(container, 'layout', {
      nativeEvent: { layout: { height: 800 } },
    });

    expect(await screen.findByText('Test')).toBeOnTheScreen();
    expect(screen.getByLabelText('Playback settings')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Like, 1 likes'));
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith('/login?redirectTo=%2Frunway'),
    );
  });
});
