import type { OnboardingStorage } from './onboarding-storage';

const KEY = 'kikae.onboarding.seen';

/** Web implementation backed by `localStorage` (behind the same interface). */
export const onboardingStorage: OnboardingStorage = {
  async getSeen() {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(KEY) === '1';
  },
  async setSeen() {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(KEY, '1');
  },
};
