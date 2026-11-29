import type { PreferenceStorage } from './preference-storage';

const KEY_PREFIX = 'kikae.preference.';

/** Web implementation backed by `localStorage` (non-sensitive value only). */
export const preferenceStorage: PreferenceStorage = {
  async get(key) {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(`${KEY_PREFIX}${key}`);
  },
  async set(key, value) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(`${KEY_PREFIX}${key}`, value);
  },
};
