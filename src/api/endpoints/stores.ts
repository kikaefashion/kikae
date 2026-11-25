import { z } from 'zod';

import { request, requestData } from '../client';
import { ApiError } from '../errors';
import { bool, id, money, units } from '../helpers';
import { getUserId } from '../identity';

/**
 * Store endpoints:
 * - `GET /getStores`          -> `StoreController::index` (directory, public)
 * - `GET /store/get/{id}`     -> `StoreController::myStore` (detail, public,
 *   `{ success, store }`, 404 `{ message }` when missing/inactive/unapproved)
 * - `POST /getStoreProducts`  -> `ProductController::index` by `store_id`
 * - `POST /getFollowers`      -> `FollowController::index` by `store_id`
 * - `POST /getStoreLikes`     -> `StorelikesController::index` by `store_id`
 * - `POST /storeFollower`     -> `FollowController::store` (add-only; "already
 *   following" is HTTP 200 `status:false` — treated as idempotent success)
 * - `POST /deleteFollowing`   -> `FollowController::destroy`
 *
 * Every schema declares only the fields the app renders, so the private
 * store-owner data the backend embeds (owner email, phone, OTP `code`,
 * password-like `hash`, `balance`, `addresses`, subscriptions, videos, stories,
 * availability) never reaches state, logs or tests. `phone`/`address` are the
 * one deliberate exception — the storefront shows them as contact details.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Coerces a missing or `null` list to `[]` — the backend nulls empty relations. */
function list<T extends z.ZodTypeAny>(item: T): z.ZodType<z.infer<T>[]> {
  return z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);
}

// ---------- Directory ----------

export const StoreSummarySchema = z.object({
  id,
  name: z.string(),
  primary_media: z.string().nullable(),
  logo: z.string().nullable(),
});

export type StoreSummary = z.infer<typeof StoreSummarySchema>;

export function fetchStores(signal?: AbortSignal): Promise<StoreSummary[]> {
  return requestData({
    base: 'api',
    path: '/getStores',
    auth: false,
    signal,
    dataSchema: list(StoreSummarySchema),
  });
}

// ---------- Store detail ----------

export const StoreDetailSchema = z.object({
  id,
  name: z.string(),
  logo: z.string().nullable(),
  primary_media: z.string().nullable(),
  description: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  views: z.coerce.number().int().nonnegative().optional().default(0),
  user_id: id.nullable().optional(),
});

export type StoreDetail = z.infer<typeof StoreDetailSchema>;

/**
 * Returns the parsed store, or `null` when it does not exist — HTTP 404 or a
 * `success: false` body both mean "not found" (mirrors `fetchProduct`).
 */
export async function fetchStore(
  storeId: string | number,
  signal?: AbortSignal,
): Promise<StoreDetail | null> {
  let json: unknown;
  try {
    json = await request({
      base: 'api',
      path: `/store/get/${storeId}`,
      auth: false,
      signal,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.kind === 'http' &&
      error.status === 404
    ) {
      return null;
    }
    throw error;
  }

  if (!isRecord(json)) return null;
  if (json.success === false) return null;
  const store = json.store;
  if (store == null) return null;

  const parsed = StoreDetailSchema.safeParse(store);
  if (!parsed.success) {
    if (__DEV__) {
      const fields = parsed.error.issues
        .map((issue) => issue.path.join('.') || '(root)')
        .join(', ');
      console.warn(`Store ${storeId}: schema mismatch on field(s): ${fields}`);
    }
    throw new ApiError(
      'parse',
      'Response data did not match the expected shape',
    );
  }
  return parsed.data;
}


// ---------- Store products ----------

const RatingSchema = z.object({ rating: z.coerce.number() });
const MediaSchema = z.object({ url: z.string().nullable() });
const LikeSchema = z.object({
  user_id: id,
  like: z.union([z.boolean(), z.number()]),
});

export const StoreProductSchema = z.object({
  id,
  name: z.string(),
  price: money,
  old_price: money.nullable(),
  units,
  thrift: bool.nullable(),
  isMakeup: bool.optional(),
  ratings: list(RatingSchema),
  media: list(MediaSchema),
  shop: z
    .object({ id, name: z.string() })
    .nullable()
    .optional()
    .default(null),
  likes: list(LikeSchema),
});

export type StoreProduct = z.infer<typeof StoreProductSchema>;

export function fetchStoreProducts(
  storeId: string | number,
  signal?: AbortSignal,
): Promise<StoreProduct[]> {
  return requestData({
    base: 'api',
    path: '/getStoreProducts',
    method: 'POST',
    body: { store_id: storeId },
    auth: false,
    signal,
    dataSchema: list(StoreProductSchema),
  });
}

// ---------- Followers ----------

export const FollowSchema = z.object({
  id,
  store_id: id,
  user_id: id,
});

export type Follow = z.infer<typeof FollowSchema>;

export function fetchStoreFollowers(
  storeId: string | number,
  signal?: AbortSignal,
): Promise<Follow[]> {
  return requestData({
    base: 'api',
    path: '/getFollowers',
    method: 'POST',
    body: { store_id: storeId },
    auth: false,
    signal,
    dataSchema: list(FollowSchema),
  });
}

// ---------- Store likes ("Wishes") ----------

const StoreLikeSchema = z.object({ id });

export function fetchStoreLikes(
  storeId: string | number,
  signal?: AbortSignal,
): Promise<{ id: string | number }[]> {
  return requestData({
    base: 'api',
    path: '/getStoreLikes',
    method: 'POST',
    body: { store_id: storeId },
    auth: false,
    signal,
    dataSchema: list(StoreLikeSchema),
  });
}

// ---------- Follow / unfollow ----------

/**
 * Follow and unfollow both return the updated follower list for the store.
 * "Already following" comes back as HTTP 200 `status:false` with the message
 * "You are currently following this store." — treated as idempotent success so
 * a stale double-tap never surfaces an error.
 */
async function followMutation(
  path: string,
  storeId: string | number,
): Promise<Follow[]> {
  const json = await request({
    base: 'api',
    path,
    method: 'POST',
    body: { store_id: storeId, user_id: getUserId() },
    auth: false,
  });

  if (!isRecord(json)) {
    throw new ApiError('parse', 'Response body was not a JSON object');
  }

  const message =
    typeof json.message === 'string' ? json.message : 'Request failed';
  const failed =
    json.status === false ||
    json.status === 0 ||
    json.status === '0' ||
    json.success === false;
  if (failed && !/currently following/i.test(message)) {
    throw new ApiError('api', message);
  }

  const data = 'data' in json ? json.data : null;
  const parsed = list(FollowSchema).safeParse(data);
  if (!parsed.success) {
    if (__DEV__) console.warn(`${path}: schema mismatch on followers list`);
    throw new ApiError('parse', 'Response data did not match the expected shape');
  }
  return parsed.data;
}

export function followStore(storeId: string | number): Promise<Follow[]> {
  return followMutation('/storeFollower', storeId);
}

export function unfollowStore(storeId: string | number): Promise<Follow[]> {
  return followMutation('/deleteFollowing', storeId);
}
