import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { createVideoPlayer, type VideoPlayer } from 'expo-video';

export const MAX_PLAYERS = 3;

function makePlayer(url: string): VideoPlayer {
  const player = createVideoPlayer(url);
  player.loop = true;
  player.audioMixingMode = 'mixWithOthers';
  return player;
}

interface PoolSnapshot {
  players: Map<string, VideoPlayer>;
}

interface PoolStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PoolSnapshot;
  reconcile: (urls: readonly (string | null)[]) => void;
  releaseAll: () => void;
}

/** A mutable, per-hook-instance external store backed by a `useSyncExternalStore`. */
function createPoolStore(): PoolStore {
  const players = new Map<string, VideoPlayer>();
  const listeners = new Set<() => void>();
  let snapshot: PoolSnapshot = { players };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const getSnapshot = () => snapshot;

  const reconcile = (urls: readonly (string | null)[]) => {
    const needed = new Set(urls.filter((url): url is string => url !== null));
    let changed = false;

    for (const [url, player] of Array.from(players)) {
      if (!needed.has(url)) {
        player.release();
        players.delete(url);
        changed = true;
      }
    }

    for (const url of needed) {
      if (!players.has(url)) {
        // Safety valve; the window is already ≤ MAX_PLAYERS so this never fires.
        while (players.size >= MAX_PLAYERS) {
          const oldest = players.keys().next().value;
          if (oldest === undefined) break;
          players.get(oldest)?.release();
          players.delete(oldest);
        }
        players.set(url, makePlayer(url));
        changed = true;
      }
    }

    if (changed) {
      snapshot = { players };
      for (const listener of listeners) listener();
    }
  };

  const releaseAll = () => {
    for (const player of players.values()) player.release();
    players.clear();
  };

  return { subscribe, getSnapshot, reconcile, releaseAll };
}

/**
 * A pool of at most `MAX_PLAYERS` players keyed by source url. The feed passes
 * the three windows around the active video (previous, current, next). Players
 * are created lazily, reused across scrolls by url, released when they leave
 * the window, and all released on unmount.
 */
export function usePlayerPool(urls: readonly (string | null)[]) {
  const store = useMemo(() => createPoolStore(), []);

  useEffect(() => {
    store.reconcile(urls);
  }, [urls, store]);

  useEffect(() => {
    return () => store.releaseAll();
  }, [store]);

  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  return {
    playerFor: (url: string | null | undefined): VideoPlayer | null =>
      url ? (snapshot.players.get(url) ?? null) : null,
    size: snapshot.players.size,
  };
}
