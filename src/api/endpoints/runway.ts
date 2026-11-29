import { z } from 'zod';

import { requestData } from '../client';
import { bool, dateTime, id, money, units } from '../helpers';
import { getUserId } from '../identity';

/**
 * Runway ("Boomerang") endpoints.
 *
 * - `POST /getBoomerangs` → `StorevideosController::index` (public, no body)
 *   → `{ status, message, data[] }`.
 * - `POST /runway/like` / `POST /runway/unlike` → `RunwayLikeController::store` /
 *   `destroy` (both idempotent) → `{ status, message, data: { liked, total_likes } }`.
 * - `POST /storeRunwayComments` → `RunwayCommentController::store` → the created
 *   comment (user loaded).
 *
 * The schema declares ONLY the fields the feed renders. `compression_status` is
 * an optional string and is NOT filtered on (UNVERIFIED-CODE: the backend repo
 * copy has no such column; the deployed backend returns `compressed`/`skipped`
 * and both play). The heavy private data the backend embeds (the tagged
 * product's `shop` → owner `user`, `subscriptions`, other `videos`;
 * `store_products`; product `ratings`/`reviews`/`likes`; comment `user.email`)
 * is dropped here so it never reaches state, logs or tests.
 */

/** Coerces a missing or `null` list to `[]` — the backend nulls empty relations. */
function list<T extends z.ZodTypeAny>(item: T): z.ZodType<z.infer<T>[]> {
  return z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);
}

/** Nullable text normalized to `''` — the backend nulls empty title/description. */
const text = z
  .string()
  .nullable()
  .optional()
  .transform((value) => value ?? '');

const mediaSchema = z.object({ url: z.string().nullable() });

const runwayProductSchema = z.object({
  id,
  name: z.string(),
  price: money,
  old_price: money.nullable(),
  status: z.string(),
  units,
  isMakeup: bool.optional().default(false),
  thrift: bool.nullable(),
  media: list(mediaSchema),
});

const commentUserSchema = z.object({
  id,
  fname: z.string(),
  lname: z.string(),
  profilePic: z.string().nullable().optional(),
});

export const RunwayCommentSchema = z.object({
  id,
  user_id: id,
  parent_id: id.nullable().optional().default(0),
  comment: z.string(),
  created_at: dateTime,
  user: commentUserSchema,
});

export type RunwayComment = z.infer<typeof RunwayCommentSchema>;

export const RunwayVideoSchema = z.object({
  id,
  store_id: id,
  url: z.string(),
  compression_status: z.string().optional(),
  title: text,
  description: text,
  created_at: dateTime,
  likes_count: z.coerce.number().int().nonnegative().optional().default(0),
  comments_count: z.coerce.number().int().nonnegative().optional().default(0),
  products: list(z.object({ product: runwayProductSchema })),
  comments: list(RunwayCommentSchema),
  likes: list(z.object({ user_id: id })),
});

export type RunwayVideo = z.infer<typeof RunwayVideoSchema>;

export function fetchRunway(signal?: AbortSignal): Promise<RunwayVideo[]> {
  return requestData({
    base: 'api',
    path: '/getBoomerangs',
    method: 'POST',
    auth: false,
    signal,
    dataSchema: list(RunwayVideoSchema),
  });
}

/**
 * Light row schema for the storefront Runway tab: only the fields a text row
 * renders (`id, store_id, title, description, created_at, likes_count,
 * comments_count`). The heavy feed fields (`url`, `products`, `comments`,
 * `likes`) are dropped so they never reach state.
 */
export const StoreRunwayRowSchema = z.object({
  id,
  store_id: id,
  title: text,
  description: text,
  created_at: dateTime,
  likes_count: z.coerce.number().int().nonnegative().optional().default(0),
  comments_count: z.coerce.number().int().nonnegative().optional().default(0),
});

export type StoreRunwayRow = z.infer<typeof StoreRunwayRowSchema>;

export function fetchStoreRunway(
  storeId: string | number,
  signal?: AbortSignal,
): Promise<StoreRunwayRow[]> {
  return requestData({
    base: 'api',
    path: '/getBoomerangs',
    method: 'POST',
    body: { store_id: storeId },
    auth: false,
    signal,
    dataSchema: list(StoreRunwayRowSchema),
  });
}

export interface RunwayLikeResult {
  liked: boolean;
  totalLikes: number;
}

const likeResultSchema = z.object({
  liked: bool,
  total_likes: z.coerce.number().int().nonnegative(),
});

async function setRunwayLike(
  path: '/runway/like' | '/runway/unlike',
  runwayId: string | number,
  signal?: AbortSignal,
): Promise<RunwayLikeResult> {
  const data = await requestData({
    base: 'api',
    path,
    method: 'POST',
    body: { user_id: getUserId(), runway_id: runwayId },
    auth: false,
    signal,
    dataSchema: likeResultSchema,
  });
  return { liked: data.liked, totalLikes: data.total_likes };
}

/** Idempotent like (no-op if already liked). Returns the authoritative state. */
export function likeRunway(
  runwayId: string | number,
  signal?: AbortSignal,
): Promise<RunwayLikeResult> {
  return setRunwayLike('/runway/like', runwayId, signal);
}

/** Idempotent unlike (no-op if not liked). Returns the authoritative state. */
export function unlikeRunway(
  runwayId: string | number,
  signal?: AbortSignal,
): Promise<RunwayLikeResult> {
  return setRunwayLike('/runway/unlike', runwayId, signal);
}

export function postRunwayComment(input: {
  runwayId: string | number;
  comment: string;
  parentId?: number;
}): Promise<RunwayComment> {
  return requestData({
    base: 'api',
    path: '/storeRunwayComments',
    method: 'POST',
    body: {
      runway_id: input.runwayId,
      comment: input.comment,
      user_id: getUserId(),
      parent_id: input.parentId ?? 0,
    },
    auth: false,
    dataSchema: RunwayCommentSchema,
  });
}
