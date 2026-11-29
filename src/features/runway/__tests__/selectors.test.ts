import { runwayVideo, runwayVideoTwo, storeSummaries } from '@/test-utils/msw/handlers';

import {
  applyLikeResult,
  dedupeById,
  filterByStore,
  isRunwayLikedBy,
  optimisticToggleLike,
  parseStoreId,
  parseVideoId,
  resolveAutoplay,
  resolveStoreForVideo,
} from '../selectors';

describe('runway selectors', () => {
  it('isRunwayLikedBy compares ids as numbers across strings', () => {
    expect(isRunwayLikedBy([{ user_id: 264 }], 264)).toBe(true);
    expect(isRunwayLikedBy([{ user_id: '264' }], 264)).toBe(true);
    expect(isRunwayLikedBy([{ user_id: 5 }], 264)).toBe(false);
    expect(isRunwayLikedBy([{ user_id: 264 }], null)).toBe(false);
  });

  it('resolves the store name from the cache, never product.shop', () => {
    const store = resolveStoreForVideo(runwayVideo, storeSummaries);
    expect(store?.name).toBe('Kiki Lagos');
    expect(resolveStoreForVideo({ ...runwayVideo, store_id: 'missing' }, storeSummaries)).toBeNull();
  });

  it('resolveAutoplay honors mode, connection and reduced motion', () => {
    expect(resolveAutoplay('always', true, 'wifi', false)).toBe(true);
    expect(resolveAutoplay('never', true, 'wifi', false)).toBe(false);
    expect(resolveAutoplay('wifi', true, 'wifi', false)).toBe(true);
    expect(resolveAutoplay('wifi', true, 'cellular', false)).toBe(false);
    expect(resolveAutoplay('always', true, 'wifi', true)).toBe(false);
  });

  it('validates ?v and ?store query params', () => {
    expect(parseVideoId('24')).toBe(24);
    expect(parseVideoId('0')).toBeNull();
    expect(parseVideoId('abc')).toBeNull();
    expect(parseVideoId(undefined)).toBeNull();
    expect(parseStoreId('a11501f1-a498-43d0-8113-3bb43cf7ae4b')).toBe(
      'a11501f1-a498-43d0-8113-3bb43cf7ae4b',
    );
    expect(parseStoreId('not-a-uuid')).toBeNull();
  });

  it('filters by store client-side', () => {
    const videos = [runwayVideo, runwayVideoTwo];
    expect(filterByStore(videos, 'store-2')).toHaveLength(1);
    expect(filterByStore(videos, null)).toHaveLength(2);
  });

  it('dedupes by id, keeping the first occurrence', () => {
    const items = [
      { id: 24, label: 'first' },
      { id: 25, label: 'second' },
      { id: 24, label: 'duplicate' },
    ];
    expect(dedupeById(items, (item) => item.id)).toEqual([
      { id: 24, label: 'first' },
      { id: 25, label: 'second' },
    ]);
  });

  it('applies the like response authoritatively', () => {
    const liked = applyLikeResult(runwayVideo, { liked: true, totalLikes: 2 }, 999);
    expect(liked.likes_count).toBe(2);
    expect(isRunwayLikedBy(liked.likes, 999)).toBe(true);

    const toggled = optimisticToggleLike(runwayVideo, 999, true);
    expect(toggled.likes_count).toBe(2);
    expect(isRunwayLikedBy(toggled.likes, 999)).toBe(true);
  });
});
