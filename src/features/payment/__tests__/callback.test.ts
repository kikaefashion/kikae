import {
  extractReferenceFromCallback,
  isCallbackNavigation,
} from '../callback';

const callback = 'https://www.kikae.com.ng/payment';

describe('isCallbackNavigation', () => {
  it('matches the callback by origin AND path', () => {
    expect(
      isCallbackNavigation(
        'https://www.kikae.com.ng/payment?reference=TX-1',
        callback,
      ),
    ).toBe(true);
    expect(
      isCallbackNavigation(
        'https://www.kikae.com.ng/payment?trxref=TX-2',
        callback,
      ),
    ).toBe(true);
  });

  it('rejects a lookalike path (never a substring match)', () => {
    expect(
      isCallbackNavigation('https://www.kikae.com.ng/payment.evil', callback),
    ).toBe(false);
    expect(
      isCallbackNavigation('https://www.kikae.com.ng/payment/extra', callback),
    ).toBe(false);
    expect(
      isCallbackNavigation('https://www.kikae.com.ng/payments', callback),
    ).toBe(false);
  });

  it('rejects a lookalike origin', () => {
    expect(
      isCallbackNavigation('https://www.kikae.com.ng.evil/payment', callback),
    ).toBe(false);
    expect(
      isCallbackNavigation('https://evil.kikae.com.ng/payment', callback),
    ).toBe(false);
  });

  it('rejects invalid or non-https URLs', () => {
    expect(isCallbackNavigation('not a url', callback)).toBe(false);
    expect(
      isCallbackNavigation('http://www.kikae.com.ng/payment', callback),
    ).toBe(false);
  });

  it('treats an origin-only callback as the root path', () => {
    expect(
      isCallbackNavigation(
        'https://www.kikae.com.ng/?reference=TX-1',
        'https://www.kikae.com.ng',
      ),
    ).toBe(true);
  });
});

describe('extractReferenceFromCallback', () => {
  it('reads reference then trxref', () => {
    expect(
      extractReferenceFromCallback('https://x/payment?reference=TX-1'),
    ).toBe('TX-1');
    expect(extractReferenceFromCallback('https://x/payment?trxref=TX-2')).toBe(
      'TX-2',
    );
  });

  it('returns null when the reference is missing', () => {
    expect(extractReferenceFromCallback('https://x/payment')).toBeNull();
    expect(
      extractReferenceFromCallback('https://x/payment?foo=bar'),
    ).toBeNull();
  });
});
