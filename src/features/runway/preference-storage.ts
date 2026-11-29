import * as SecureStore from 'expo-secure-store';

/** Platform-neutral non-sensitive preference storage contract. */
export interface PreferenceStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

const KEY_PREFIX = 'kikae.preference.';

/**
 * Native implementation backed by expo-secure-store. On web, Metro resolves
 * `preference-storage.web.ts` (localStorage) instead of this file. Only the
 * non-sensitive autoplay value is stored here.
 */
export const preferenceStorage: PreferenceStorage = {
  async get(key) {
    return SecureStore.getItemAsync(`${KEY_PREFIX}${key}`);
  },
  async set(key, value) {
    await SecureStore.setItemAsync(`${KEY_PREFIX}${key}`, value);
  },
};
