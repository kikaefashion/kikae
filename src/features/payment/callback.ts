interface UrlParts {
  origin: string;
  pathname: string;
}

/**
 * Splits an absolute URL into `scheme://host(:port)` and its pathname without
 * depending on the environment's `URL` implementation (Hermes vs web vs Node).
 */
function parseUrlParts(raw: string): UrlParts | null {
  const match = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]+)(\/[^?#]*)?/i.exec(raw);
  if (!match) return null;
  return {
    origin: `${match[1].toLowerCase()}://${match[2].toLowerCase()}`,
    pathname: match[3] ?? '/',
  };
}

/**
 * True only when the navigated URL has the same origin AND path as the callback
 * URL — never a substring match, so a lookalike URL is rejected.
 */
export function isCallbackNavigation(
  navUrl: string,
  callbackUrl: string,
): boolean {
  const nav = parseUrlParts(navUrl);
  const callback = parseUrlParts(callbackUrl);
  if (!nav || !callback) return false;
  return nav.origin === callback.origin && nav.pathname === callback.pathname;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Reads `reference` (or Paystack's `trxref`) from a callback query string. */
export function extractReferenceFromCallback(navUrl: string): string | null {
  const queryIndex = navUrl.indexOf('?');
  if (queryIndex === -1) return null;
  const query = navUrl.slice(queryIndex + 1);
  const hashIndex = query.indexOf('#');
  const search = hashIndex === -1 ? query : query.slice(0, hashIndex);

  for (const part of search.split('&')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = safeDecode(part.slice(0, eq));
    if (key === 'reference' || key === 'trxref') {
      const value = safeDecode(part.slice(eq + 1));
      if (value.trim().length > 0) return value;
    }
  }
  return null;
}
