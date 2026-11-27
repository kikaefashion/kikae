export const APP_URL_FALLBACK = 'https://www.kikae.com.ng';

export type ShareOutcome = 'shared' | 'copied';

/** Resolves the share-link origin: an https URL, else the fallback. */
export function resolveAppUrl(raw: string | undefined): string {
  if (raw && raw.startsWith('https://')) return raw.replace(/\/+$/, '');
  return APP_URL_FALLBACK;
}

/** Share link for a runway video — no tracking parameters. */
export function buildRunwayLink(
  appUrl: string,
  videoId: string | number,
): string {
  return `${appUrl}/runway?v=${videoId}`;
}
