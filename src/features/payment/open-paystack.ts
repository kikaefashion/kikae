import { router, type Href } from 'expo-router';

/**
 * Opens Paystack in the native WebView screen. Params are transient in-memory
 * navigation state (never persisted or logged).
 */
export function openPaystack(
  authorizationUrl: string,
  reference: string,
  callbackUrl: string,
): void {
  router.push(
    `/pay?url=${encodeURIComponent(authorizationUrl)}&reference=${encodeURIComponent(reference)}&callbackUrl=${encodeURIComponent(callbackUrl)}` as Href,
  );
}
