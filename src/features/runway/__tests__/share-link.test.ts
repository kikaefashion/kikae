import { APP_URL_FALLBACK, buildRunwayLink, resolveAppUrl } from '../share-link';

describe('share-link', () => {
  it('resolves the app url with a fallback for missing/invalid values', () => {
    expect(resolveAppUrl(undefined)).toBe(APP_URL_FALLBACK);
    expect(resolveAppUrl('http://insecure.test')).toBe(APP_URL_FALLBACK);
    expect(resolveAppUrl('https://app.test/')).toBe('https://app.test');
  });

  it('builds a /runway?v=<id> link with no tracking parameters', () => {
    expect(buildRunwayLink('https://app.test', 24)).toBe(
      'https://app.test/runway?v=24',
    );
  });
});
