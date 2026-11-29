import { useSyncExternalStore } from 'react';

import { preferenceStorage } from './preference-storage';
import type { AutoplayMode } from './selectors';

const AUTOPLAY_KEY = 'autoplay';
const DEFAULT_MODE: AutoplayMode = 'always';

let mode: AutoplayMode = DEFAULT_MODE;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAutoplayMode(): AutoplayMode {
  return mode;
}

export async function setAutoplayMode(next: AutoplayMode): Promise<void> {
  if (mode === next) return;
  mode = next;
  notify();
  await preferenceStorage.set(AUTOPLAY_KEY, next);
}

/** Hydrates the persisted autoplay mode (default `always`). */
export async function restoreAutoplayMode(): Promise<void> {
  const stored = await preferenceStorage.get(AUTOPLAY_KEY);
  mode =
    stored === 'always' || stored === 'wifi' || stored === 'never'
      ? stored
      : DEFAULT_MODE;
  notify();
}

export function useAutoplayMode(): AutoplayMode {
  return useSyncExternalStore(subscribe, () => mode, () => mode);
}
