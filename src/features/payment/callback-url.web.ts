/** Web: the bare `/payment` page on the current origin. */
export function buildCallbackUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://www.kikae.com.ng/payment';
  }
  return `${window.location.origin}/payment`;
}
