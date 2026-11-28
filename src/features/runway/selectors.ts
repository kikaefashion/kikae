import type { RunwayVideo } from '@/api/endpoints/runway';
import type { StoreSummary } from '@/api/endpoints/stores';

/** Liked state is derived from `likes[]`, never stored separately. */
export function isRunwayLikedBy(
  likes: readonly { user_id: string | number }[],
  userId: string | number | null,
): boolean {
  if (userId == null) return false;
  return likes.some((like) => Number(like.user_id) === Number(userId));
}

/** Resolves the video's store name/logo from the stores cache, never `product.shop`. */
export function resolveStoreForVideo(
  video: RunwayVideo,
  stores: readonly StoreSummary[],
): { id: string | number; name: string; logo: string | null } | null {
  const store = stores.find((entry) => String(entry.id) === String(video.store_id));
  if (!store) return null;
  return { id: store.id, name: store.name, logo: store.logo };
}

export type AutoplayMode = 'always' | 'wifi' | 'never';

/**
 * Whether autoplay is allowed. `connectionType` mirrors NetInfo's `type`
 * (`'wifi' | 'cellular' | ...`); reduced motion always disables autoplay.
 */
export function resolveAutoplay(
  mode: AutoplayMode,
  isConnected: boolean | null,
  connectionType: string,
  reducedMotion: boolean,
): boolean {
  if (reducedMotion) return false;
  if (mode === 'never') return false;
  if (mode === 'always') return true;
  return isConnected === true && connectionType === 'wifi';
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Validates `?v=` as a positive integer, else `null`. */
export function parseVideoId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

/** Validates `?store=` as a UUID, else `null`. */
export function parseStoreId(raw: string | undefined): string | null {
  if (!raw || !UUID_RE.test(raw)) return null;
  return raw;
}

/** Client-side store filter for the feed (`?store=`). */
export function filterByStore(
  videos: readonly RunwayVideo[],
  storeId: string | null,
): RunwayVideo[] {
  if (!storeId) return [...videos];
  return videos.filter((video) => String(video.store_id) === String(storeId));
}

/**
 * Keeps the first occurrence of each item by an id key. The backend can return
 * the same runway video more than once, or a video can tag the same product
 * twice; deduping keeps list keys unique so React never renders two children
 * with the same key.
 */
export function dedupeById<T>(
  items: readonly T[],
  keyOf: (item: T) => string | number,
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = String(keyOf(item));
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

/** Authoritative like application from the `/runway/like|unlike` response. */
export function applyLikeResult(
  video: RunwayVideo,
  result: { liked: boolean; totalLikes: number },
  userId: string | number,
): RunwayVideo {
  const likes = video.likes.filter((like) => Number(like.user_id) !== Number(userId));
  if (result.liked) likes.push({ user_id: userId });
  return { ...video, likes, likes_count: result.totalLikes };
}

/** Immediate optimistic flip, reconciled by `applyLikeResult` on success. */
export function optimisticToggleLike(
  video: RunwayVideo,
  userId: string | number,
  nextLiked: boolean,
): RunwayVideo {
  const likes = video.likes.filter((like) => Number(like.user_id) !== Number(userId));
  if (nextLiked) likes.push({ user_id: userId });
  const delta = nextLiked ? 1 : -1;
  return { ...video, likes, likes_count: Math.max(0, video.likes_count + delta) };
}
