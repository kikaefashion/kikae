import { z } from 'zod';

import { requestData } from '../client';
import { bool, id, money, units } from '../helpers';

/**
 * `POST /searchProducts` (public) — `ProductController::sort`. Returns
 * `{ status, message, data: { products, stores } }`. Products match `name`
 * (LIKE) only; stores match name/description/address/area or product name.
 * Empty results serialize as `null`; this schema coerces them to `[]` and
 * declares only the card fields, so the private store-owner data the backend
 * embeds (owner email, phone, OTP `code`, password-like `hash`, `balance`,
 * `addresses`) never reaches state, logs or tests.
 */

const LikeSchema = z.object({
  user_id: id,
  like: z.union([z.boolean(), z.number()]),
});

const RatingSchema = z.object({ rating: z.coerce.number() });

const MediaSchema = z.object({ url: z.string().nullable() });

/** The search payload uses `shop` (the Product model relation), not `store`. */
const SearchShopSchema = z
  .object({ id, name: z.string() })
  .nullable()
  .optional()
  .default(null);

export const SearchProductSchema = z.object({
  id,
  name: z.string(),
  price: money,
  old_price: money.nullable(),
  units,
  thrift: bool.nullable(),
  isMakeup: bool.optional(),
  ratings: z.array(RatingSchema).optional().default([]),
  media: z.array(MediaSchema).optional().default([]),
  shop: SearchShopSchema,
  likes: z.array(LikeSchema).optional().default([]),
  product_subcategory_id: id.nullable().optional(),
  product_type_id: id.nullable().optional(),
});

export type SearchProduct = z.infer<typeof SearchProductSchema>;

export const StoreResultSchema = z.object({
  id,
  name: z.string(),
  logo: z.string().nullable(),
});

export type StoreResult = z.infer<typeof StoreResultSchema>;

function nullableList<T extends z.ZodTypeAny>(item: T): z.ZodType<z.infer<T>[]> {
  return z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);
}

export const SearchDataSchema = z.object({
  products: nullableList(SearchProductSchema),
  stores: nullableList(StoreResultSchema),
});

export type SearchData = z.infer<typeof SearchDataSchema>;

export interface SearchParams {
  /** Search text; the search is valid from 2 characters. */
  q?: string;
  /** Product category id (category browsing + Home's `categoryId`). */
  category?: string | number;
  /** Subcategory / product type ids (client-side filters). */
  sub?: string | number;
  type?: string | number;
}

export function fetchSearch(
  params: SearchParams,
  signal?: AbortSignal,
): Promise<SearchData> {
  const body: Record<string, unknown> = {};
  if (params.q) body.name = params.q;
  if (params.category) body.product_category_id = params.category;

  return requestData({
    base: 'api',
    path: '/searchProducts',
    method: 'POST',
    body,
    auth: false,
    signal,
    dataSchema: SearchDataSchema,
  });
}
