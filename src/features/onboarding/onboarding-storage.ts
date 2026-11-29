import * as SecureStore from 'expo-secure-store';

/** Platform-neutral storage for the boolean "seen onboarding" flag. */
export interface OnboardingStorage {
  getSeen(): Promise<boolean>;
  setSeen(): Promise<void>;
}

const KEY = 'kikae.onboarding.seen';

/**
 * Native implementation backed by expo-secure-store. On web, Metro resolves
 * `onboarding-storage.web.ts` (localStorage) instead of this file. The flag is
 * a plain boolean — never account data.
 */
export const onboardingStorage: OnboardingStorage = {
  async getSeen() {
    return (await SecureStore.getItemAsync(KEY)) === '1';
  },
  async setSeen() {
    await SecureStore.setItemAsync(KEY, '1');
  },
};
