import { useEffect, useRef, useState } from 'react';
import { createVideoPlayer, type VideoPlayer } from 'expo-video';

export const MAX_PLAYERS = 3;

function makePlayer(url: string): VideoPlayer {
  const player = createVideoPlayer(url);
  player.loop = true;
  player.audioMixingMode = 'mixWithOthers';
  return player;
}

/**
 * A pool of at most `MAX_PLAYERS` players keyed by source url. The feed passes
 * the three windows around the active video (previous, current, next). Players
 * are created lazily, reused across scrolls by url, released when they leave
 * the window, and all released on unmount.
 */
export function usePlayerPool(urls: readonly (string | null)[]) {
  const pool = useRef(new Map<string, VideoPlayer>());
  const [version, setVersion] = useState(0);

  const key = urls.map((url) => url ?? '\u0000').join('\u0000');

  useEffect(() => {
    const needed = new Set(urls.filter((url): url is string => url !== null));
    const map = pool.current;

    for (const [url, player] of Array.from(map)) {
      if (!needed.has(url)) {
        player.release();
        map.delete(url);
      }
    }

    for (const url of needed) {
      if (!map.has(url)) {
        // Safety valve; the window is already ≤ MAX_PLAYERS so this never fires.
        while (map.size >= MAX_PLAYERS) {
          const oldest = map.keys().next().value;
          if (oldest === undefined) break;
          map.get(oldest)?.release();
          map.delete(oldest);
        }
        map.set(url, makePlayer(url));
      }
    }

    setVersion((value) => value + 1);
  }, [key]);

  useEffect(() => {
    return () => {
      for (const player of pool.current.values()) player.release();
      pool.current.clear();
    };
  }, []);

  return {
    playerFor: (url: string | null | undefined): VideoPlayer | null =>
      url ? (pool.current.get(url) ?? null) : null,
    size: pool.current.size,
  };
}
