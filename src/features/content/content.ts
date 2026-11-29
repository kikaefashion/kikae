import { parseIsoDate } from '@/utils/date';

/**
 * Pure content helpers for Fashion news (F12) and Help & legal (F11).
 * No I/O, no React — fully unit-testable.
 */

/** Split long plain-text content into paragraphs on blank lines; single line
 * breaks inside a paragraph are preserved. `\r\n` is normalized first. */
export function splitParagraphs(content: string): string[] {
  return content
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

const EXCERPT_LENGTH = 140;

/**
 * Excerpt = the API `excerpt` when present, otherwise the first ~140 chars of
 * `content` as plain text (whitespace collapsed). Never interprets HTML — the
 * value stays a literal string so it can only ever render as plain text.
 */
export function deriveExcerpt(
  excerpt: string | null | undefined,
  content: string,
): string {
  const provided = (excerpt ?? '').trim();
  if (provided) return provided;

  const plain = content.replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  if (plain.length <= EXCERPT_LENGTH) return plain;
  return `${plain.slice(0, EXCERPT_LENGTH).trimEnd()}…`;
}

export interface Publishable {
  status: string;
  published_at: string | null;
}

/**
 * Published = `status === "published"` AND `published_at` is not in the future.
 * A null `published_at` is treated as "not scheduled", so it passes; an invalid
 * date is filtered out.
 */
export function isPublishedArticle(
  article: Publishable,
  now = Date.now(),
): boolean {
  if (article.status !== 'published') return false;
  if (!article.published_at) return true;
  const time = parseIsoDate(article.published_at).getTime();
  return Number.isFinite(time) && time <= now;
}

/** Newest-first by `published_at`; null/absent dates sort last. */
export function sortNewsNewestFirst<T extends Publishable>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => {
    const aTime = a.published_at ? parseIsoDate(a.published_at).getTime() : 0;
    const bTime = b.published_at ? parseIsoDate(b.published_at).getTime() : 0;
    return (
      (Number.isFinite(bTime) ? bTime : 0) -
      (Number.isFinite(aTime) ? aTime : 0)
    );
  });
}

/** Filters to published, not-in-the-future articles and sorts newest first. */
export function publishedNews<T extends Publishable>(
  items: readonly T[],
  now = Date.now(),
): T[] {
  return sortNewsNewestFirst(items.filter((item) => isPublishedArticle(item, now)));
}

/** Share link for a news article — no tracking parameters. */
export function buildNewsLink(appUrl: string, id: string | number): string {
  return `${appUrl.replace(/\/+$/, '')}/news/${id}`;
}

const CONTACT_SCHEMES = ['mailto:', 'tel:', 'https://'] as const;

/**
 * Validates a contact/support URL. Only `mailto:`, `tel:` and `https://`
 * (including `https://wa.me/…`) pass; `javascript:` and other schemes are
 * rejected so they can never be handed to `Linking.openURL`.
 */
export function isAllowedContactLink(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  return CONTACT_SCHEMES.some(
    (scheme) =>
      value.startsWith(scheme) && value.length > scheme.length,
  );
}

/** Builds a `mailto:` link from a bare email address (trimmed). */
export function mailtoLink(email: string): string {
  return `mailto:${email.trim()}`;
}
