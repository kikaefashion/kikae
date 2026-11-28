/** App name used as the fallback and suffix for web document titles. */
export const APP_TITLE = 'Kikae';

/**
 * Per-route page titles. Centralized here so the strings can be localized
 * later without touching the routes. `formatDocumentTitle` composes each into
 * the "<title> | Kikae" format.
 */
export const PAGE_TITLES = {
  login: 'Log in',
  register: 'Register',
  verifyEmail: 'Verify email',
  forgotPassword: 'Forgot password',
  resetPassword: 'Reset password',
  onboarding: 'Onboarding',
  home: 'Home',
  discover: 'Discover',
  discoverSearch: 'Search',
  runway: 'Runway',
  makeup: 'Makeup',
  profile: 'Profile',
  cart: 'Cart',
  checkout: 'Checkout',
  notifications: 'Notifications',
  stores: 'Stores',
  store: 'Store',
  freebies: 'Freebies',
  orders: 'Orders',
  support: 'Contact support',
  settings: 'Settings',
  fashionNews: 'Fashion news',
  help: 'Help & support',
  terms: 'Terms',
  privacy: 'Privacy policy',
  designSystem: 'Design system',
  account: 'Account',
  addresses: 'Addresses',
  wishlist: 'Wishlist',
  deleteAccount: 'Delete account',
} as const;

export type PageTitleKey = keyof typeof PAGE_TITLES;

/** Builds a full document title: "Log in | Kikae", or just "Kikae" when omitted. */
export function formatDocumentTitle(pageTitle?: string): string {
  return pageTitle ? `${pageTitle} | ${APP_TITLE}` : APP_TITLE;
}
