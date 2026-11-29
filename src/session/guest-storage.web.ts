import type { GuestStorage } from './guest-storage';

const KEY = 'kikae.auth.guest';

/** Web implementation backed by `localStorage` (behind the same interface). */
export const guestStorage: GuestStorage = {
  async get() {
    // Guard for static/server rendering where `window` is unavailable.
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(KEY) === '1';
  },
  async set() {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(KEY, '1');
  },
  async remove() {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(KEY);
  },
};
