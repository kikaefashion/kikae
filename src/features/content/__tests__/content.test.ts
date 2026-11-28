import {
  buildNewsLink,
  deriveExcerpt,
  isAllowedContactLink,
  isPublishedArticle,
  mailtoLink,
  publishedNews,
  splitParagraphs,
} from '../content';

const NOW = Date.UTC(2026, 0, 1);

describe('splitParagraphs', () => {
  it('splits on blank lines and preserves single newlines', () => {
    expect(splitParagraphs('a\nb\n\nc')).toEqual(['a\nb', 'c']);
  });

  it('normalizes CRLF and drops whitespace-only paragraphs', () => {
    expect(splitParagraphs('a\r\n\r\n \n b')).toEqual(['a', 'b']);
  });

  it('returns [] for empty or whitespace-only content', () => {
    expect(splitParagraphs('')).toEqual([]);
    expect(splitParagraphs('   \n  ')).toEqual([]);
  });
});

describe('deriveExcerpt', () => {
  it('prefers the API excerpt', () => {
    expect(deriveExcerpt('short', 'long content here')).toBe('short');
  });

  it('falls back to the first ~140 chars of content as plain text', () => {
    const content = 'word '.repeat(100);
    const out = deriveExcerpt(null, content);
    expect(out.length).toBeLessThanOrEqual(141);
    expect(out.endsWith('…')).toBe(true);
  });

  it('handles a single very long word without word boundaries', () => {
    const out = deriveExcerpt(null, 'x'.repeat(300));
    expect(out.length).toBe(141);
    expect(out.endsWith('…')).toBe(true);
  });

  it('returns empty for null excerpt and empty content', () => {
    expect(deriveExcerpt(null, '')).toBe('');
    expect(deriveExcerpt('   ', '   ')).toBe('');
  });

  it('treats HTML-looking text literally (never parsed)', () => {
    expect(deriveExcerpt(null, '<b>bold</b> text')).toContain('<b>bold</b>');
  });
});

describe('isPublishedArticle', () => {
  it('requires status published', () => {
    expect(
      isPublishedArticle(
        { status: 'draft', published_at: '2020-01-01T00:00:00.000000Z' },
        NOW,
      ),
    ).toBe(false);
  });

  it('rejects a future published_at', () => {
    expect(
      isPublishedArticle(
        { status: 'published', published_at: '2099-01-01T00:00:00.000000Z' },
        NOW,
      ),
    ).toBe(false);
  });

  it('accepts a past published_at and a null published_at', () => {
    expect(
      isPublishedArticle(
        { status: 'published', published_at: '2020-01-01T00:00:00.000000Z' },
        NOW,
      ),
    ).toBe(true);
    expect(
      isPublishedArticle({ status: 'published', published_at: null }, NOW),
    ).toBe(true);
  });
});

describe('publishedNews', () => {
  it('filters to published + not future and sorts newest first', () => {
    const items = [
      { id: 1, status: 'published', published_at: '2020-01-01T00:00:00.000000Z' },
      { id: 2, status: 'published', published_at: '2024-01-01T00:00:00.000000Z' },
      { id: 3, status: 'draft', published_at: null },
      { id: 4, status: 'published', published_at: '2099-01-01T00:00:00.000000Z' },
    ];
    expect(publishedNews(items, NOW).map((item) => item.id)).toEqual([2, 1]);
  });
});

describe('buildNewsLink', () => {
  it('builds a /news/<id> link without tracking params', () => {
    expect(buildNewsLink('https://www.kikae.com.ng/', 7)).toBe(
      'https://www.kikae.com.ng/news/7',
    );
    expect(buildNewsLink('https://www.kikae.com.ng', 7)).toBe(
      'https://www.kikae.com.ng/news/7',
    );
  });
});

describe('isAllowedContactLink', () => {
  it('accepts mailto, tel and wa.me (https)', () => {
    expect(isAllowedContactLink('mailto:a@b.com')).toBe(true);
    expect(isAllowedContactLink('tel:+2348000000000')).toBe(true);
    expect(isAllowedContactLink('https://wa.me/2348000000000')).toBe(true);
  });

  it('rejects javascript: and other schemes', () => {
    expect(isAllowedContactLink('javascript:alert(1)')).toBe(false);
    expect(isAllowedContactLink('ftp://example.com')).toBe(false);
    expect(isAllowedContactLink('')).toBe(false);
  });
});

describe('mailtoLink', () => {
  it('builds a trimmed mailto link', () => {
    expect(mailtoLink(' a@b.com ')).toBe('mailto:a@b.com');
  });
});
