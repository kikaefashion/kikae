import { createVideoPlayer } from 'expo-video';

import { renderHook, waitFor } from '@/test-utils/render';

import { usePlayerPool } from '../use-player-pool';

describe('usePlayerPool', () => {
  beforeEach(() => {
    (createVideoPlayer as jest.Mock).mockClear();
  });

  it('never exceeds 3 players, reuses by url, and releases on unmount', async () => {
    const { result, rerender, unmount } = await renderHook(
      (urls: readonly (string | null)[]) => usePlayerPool(urls),
      { initialProps: ['a', 'b', 'c'] as readonly (string | null)[] },
    );

    await waitFor(() => expect(result.current.size).toBe(3));
    expect(createVideoPlayer).toHaveBeenCalledTimes(3);

    // Same window → reuse, no new players.
    rerender(['a', 'b', 'c']);
    expect(createVideoPlayer).toHaveBeenCalledTimes(3);
    expect(result.current.size).toBeLessThanOrEqual(3);

    // Scroll: 'a' released, 'd' created → still at most 3.
    rerender(['b', 'c', 'd']);
    await waitFor(() => expect(result.current.size).toBe(3));
    expect(result.current.size).toBeLessThanOrEqual(3);

    // Shrink the window → the extra player is released.
    rerender(['b', 'c', null]);
    await waitFor(() => expect(result.current.size).toBe(2));

    const firstPlayer = (createVideoPlayer as jest.Mock).mock.results[0].value;
    unmount();
    expect(firstPlayer.release).toHaveBeenCalled();
  });
});
