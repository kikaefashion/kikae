/** Web: full-page redirect to Paystack; Paystack returns to `/payment`. */
export function openPaystack(
  authorizationUrl: string,
  _reference: string,
  _callbackUrl: string,
): void {
  window.location.assign(authorizationUrl);
}
