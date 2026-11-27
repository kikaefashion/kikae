import { AppState, type AppStateStatus } from 'react-native';

import { act, renderHook, waitFor } from '@/test-utils/render';

import { usePlaybackGate } from '../use-playback-gate';

jest.mock('expo-router', () => ({
  useIsFocused: jest.fn(() => true),
}));

describe('usePlaybackGate', () => {
  it('flips appActive on AppState background/active events', async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    const spy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation(((
        type: string,
        listener: (state: AppStateStatus) => void,
      ) => {
        if (type === 'change') listeners.push(listener);
        return { remove: jest.fn() };
      }) as never);

    const { result } = await renderHook(() => usePlaybackGate());
    expect(listeners).toHaveLength(1);

    await act(async () => listeners[0]('background'));
    await waitFor(() => expect(result.current.appActive).toBe(false));

    await act(async () => listeners[0]('active'));
    await waitFor(() => expect(result.current.appActive).toBe(true));

    spy.mockRestore();
  });
});
