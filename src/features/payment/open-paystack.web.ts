import type { InitiateSpec } from './initiate';

/** Web: full-page redirect to Paystack; the backend owns the return. */
export function openPaystack(
  authorizationUrl: string,
  _initiate: InitiateSpec,
): void {
  window.location.assign(authorizationUrl);
}
