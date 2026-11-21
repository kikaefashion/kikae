import Constants from 'expo-constants';

/**
 * The bare `/payment` callback URL. Native has no `window`, so the origin comes
 * from app.config.ts `extra.apiBaseUrl` (the per-env frontend web origin).
 */
export function buildCallbackUrl(): string {
  const extra = Constants.expoConfig?.extra as
    { apiBaseUrl?: string } | undefined;
  const origin = extra?.apiBaseUrl ?? 'https://www.kikae.com.ng';
  return `${origin}/payment`;
}
