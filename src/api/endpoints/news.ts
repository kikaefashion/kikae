import { z } from 'zod';

import { requestData } from '../client';

/**
 * Fashion news (F12) endpoints.
 *
 * - `GET /customer/v2/browse/fashion-news?page=N` → `BrowseMoreController::fashionNews`
 *   (public) → a Laravel paginator `{ current_page, last_page, per_page, total, data[] }`.
 *   The list rows carry the full article (including the long `content`), so the LIST
 *   schema below deliberately does NOT declare `content` — it never reaches list state.
 * - `GET /customer/v2/browse/fashion-news/{id}` → `fashionNewsShow` (public) → the full
 *   article (with `content`), or a 404 `{ status:false, message:'Fashion news not found.' }`.
 *
 * Only the fields the app renders are declared; any extra fields the backend serializes
 * (e.g. `updated_at`, `author_id`) are dropped by the parser.
 */

/** Auto-increment primary key (backend serializes it as a JSON number). */
const newsId = z.coerce.number().int().positive();

/** Nullable text normalized to `''` — the backend nulls empty excerpt/image/author. */
const text = z
  .string()
  .nullable()
  .optional()
  .transform((value) => value ?? '');

/** Nullable ISO timestamp — `published_at` may be null for drafts. */
const nullableDateTime = z.string().nullable();

export const NewsListItemSchema = z.object({
  id: newsId,
  title: z.string(),
  excerpt: text,
  image: text,
  status: z.string(),
  published_at: nullableDateTime,
  author: text,
});

export type NewsListItem = z.infer<typeof NewsListItemSchema>;

export const NewsArticleSchema = NewsListItemSchema.extend({
  content: z.string(),
});

export type NewsArticle = z.infer<typeof NewsArticleSchema>;

/** Laravel paginator shape (the envelope's `data`). */
export const NewsListPageSchema = z.object({
  current_page: z.coerce.number().int().nonnegative(),
  last_page: z.coerce.number().int().nonnegative(),
  per_page: z.coerce.number().int().nonnegative(),
  total: z.coerce.number().int().nonnegative(),
  data: z.array(NewsListItemSchema),
});

export type NewsListPage = z.infer<typeof NewsListPageSchema>;

export function fetchNewsList(
  page: number,
  signal?: AbortSignal,
): Promise<NewsListPage> {
  return requestData({
    base: 'api',
    path: `/customer/v2/browse/fashion-news?page=${page}`,
    auth: false,
    signal,
    dataSchema: NewsListPageSchema,
  });
}

export function fetchNewsArticle(
  id: number | string,
  signal?: AbortSignal,
): Promise<NewsArticle> {
  return requestData({
    base: 'api',
    path: `/customer/v2/browse/fashion-news/${id}`,
    auth: false,
    signal,
    dataSchema: NewsArticleSchema,
  });
}
