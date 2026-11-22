import { router, type Href } from 'expo-router';

import type { InitiateSpec } from './initiate';

/**
 * Opens Paystack in the native WebView screen. The url is transient in-memory
 * navigation state (never persisted or logged); the mode/product decide where
 * the customer returns on close.
 */
export function openPaystack(
  authorizationUrl: string,
  initiate: InitiateSpec,
): void {
  const params = [`url=${encodeURIComponent(authorizationUrl)}`];
  if (initiate.kind === 'buyNow') {
    params.push(
      'mode=buyNow',
      `product=${encodeURIComponent(String(initiate.productId))}`,
    );
  } else {
    params.push('mode=cart');
  }
  router.push(`/pay?${params.join('&')}` as Href);
}
