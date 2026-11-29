import * as SecureStore from 'expo-secure-store';

/** Platform-neutral guest-flag storage contract. */
export interface GuestStorage {
  get(): Promise<boolean>;
  set(): Promise<void>;
  remove(): Promise<void>;
}

const KEY = 'kikae.auth.guest';

/**
 * Native/default implementation backed by expo-secure-store. On web, Metro
 * resolves `guest-storage.web.ts` (localStorage) instead of this file.
 */
export const guestStorage: GuestStorage = {
  async get() {
    return (await SecureStore.getItemAsync(KEY)) === '1';
  },
  async set() {
    await SecureStore.setItemAsync(KEY, '1');
  },
  async remove() {
    await SecureStore.deleteItemAsync(KEY);
  },
};
