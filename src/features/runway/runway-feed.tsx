import { useNetInfo } from '@react-native-community/netinfo';
import { useIsFocused, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUserId } from '@/api/identity';
import type { RunwayVideo } from '@/api/endpoints/runway';
import { useRunway } from '@/api/queries/use-runway';
import { useStores } from '@/api/queries/use-store';
import { DocumentTitle } from '@/components/document-title';
import { TAB_BAR_HEIGHT, TOP_BAR_HEIGHT } from '@/components/navigation/nav-config';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IconButton } from '@/components/ui/icon-button';
import { OfflineState, useConnectivity } from '@/components/ui/offline-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth, resolveHeartAction } from '@/features/auth/require-auth';
import { useSessionStatus } from '@/session/session-store';
import { useDesktopLayout } from '@/utils/layout';
import { mediaUrl } from '@/utils/media-url';

import { useAutoplayMode } from './autoplay-store';
import { CommentsSheet } from './comments-sheet';
import {
  dedupeById,
  filterByStore,
  isRunwayLikedBy,
  parseStoreId,
  parseVideoId,
  resolveAutoplay,
  resolveStoreForVideo,
} from './selectors';
import { shareRunway } from './share';
import { usePlayerPool } from './use-player-pool';
import { useReducedMotion } from './use-reduced-motion';
import { useRunwayLike } from './use-runway-like';
import { VideoRow } from './video-row';

/** The Runway tab: a vertical, paged, full-bleed short-video feed. */
export function RunwayFeed() {
  const params = useLocalSearchParams<{ v?: string; store?: string }>();
  const videoId = parseVideoId(params.v);
  const storeId = parseStoreId(params.store);

  const focused = useIsFocused();
  const query = useRunway(focused);
  const storesQuery = useStores();
  const stores = storesQuery.data ?? [];

  const { isConnected } = useConnectivity();
  const netInfo = useNetInfo();
  const autoplayMode = useAutoplayMode();
  const reducedMotion = useReducedMotion();
  const shouldAutoplay = resolveAutoplay(
    autoplayMode,
    isConnected,
    netInfo.type,
    reducedMotion,
  );

  const status = useSessionStatus();
  const signedIn = status === 'signedIn';
  const userId = getUserId();
  const toast = useToast();
  const router = useRouter();

  const videos = useMemo(
    () => dedupeById(filterByStore(query.data ?? [], storeId), (video) => video.id),
    [query.data, storeId],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [commentVideoId, setCommentVideoId] = useState<string | number | null>(
    null,
  );
  const listRef = useRef<FlatList<RunwayVideo>>(null);

  // Each page is full-bleed, so it must match the visible content area. Measure
  // it from `onLayout`, but fall back to the window minus the app chrome on web
  // where `onLayout` on an empty flex container can be unreliable.
  const insets = useSafeAreaInsets();
  const isDesktop = useDesktopLayout();
  const { height: windowHeight } = useWindowDimensions();
  const chromeHeight = isDesktop
    ? TOP_BAR_HEIGHT.desktop + insets.top
    : TOP_BAR_HEIGHT.mobile + insets.top + TAB_BAR_HEIGHT + insets.bottom;
  const [measuredPageHeight, setMeasuredPageHeight] = useState(0);
  const pageHeight =
    measuredPageHeight > 0
      ? measuredPageHeight
      : Math.max(0, windowHeight - chromeHeight);

  const poolUrls = useMemo(
    () => [
      videos[activeIndex - 1]?.url ? mediaUrl(videos[activeIndex - 1].url) : null,
      videos[activeIndex]?.url ? mediaUrl(videos[activeIndex].url) : null,
      videos[activeIndex + 1]?.url ? mediaUrl(videos[activeIndex + 1].url) : null,
    ],
    [videos, activeIndex],
  );

  const pool = usePlayerPool(poolUrls);
  const { toggle: toggleLike, isPending: likePending } = useRunwayLike(userId);

  const runwayHref = useMemo(() => {
    const parts: string[] = [];
    if (params.v) parts.push(`v=${params.v}`);
    if (params.store) parts.push(`store=${params.store}`);
    return parts.length > 0 ? `/runway?${parts.join('&')}` : '/runway';
  }, [params.v, params.store]);

  const handleLike = useCallback(
    (video: RunwayVideo) => {
      const action = resolveHeartAction(status);
      if (action === 'wait') return;
      if (action === 'login') {
        router.push(requireAuth('/runway' as Href, false, runwayHref));
        return;
      }
      toggleLike(video, isRunwayLikedBy(video.likes, userId));
    },
    [status, toggleLike, userId, router, runwayHref],
  );

  const handleComment = useCallback((video: RunwayVideo) => {
    setCommentVideoId(video.id);
  }, []);

  const handleShare = useCallback(
    async (video: RunwayVideo) => {
      const outcome = await shareRunway(video);
      if (outcome === 'copied') toast.info('Link copied');
    },
    [toast],
  );

  const handleNext = useCallback(() => {
    const next = Math.min(activeIndex + 1, videos.length - 1);
    if (next !== activeIndex) {
      listRef.current?.scrollToIndex({ index: next, animated: true });
    }
  }, [activeIndex, videos.length]);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    if (next > 0 && next !== measuredPageHeight) setMeasuredPageHeight(next);
  };

  const activeVideo = videos[activeIndex];
  const title =
    videoId != null && activeVideo ? activeVideo.title : PAGE_TITLES.runway;

  // Derived from the cache so a posted comment re-renders the open sheet.
  const commentVideo =
    commentVideoId != null
      ? (videos.find((video) => Number(video.id) === Number(commentVideoId)) ??
        null)
      : null;

  const scrollToIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, videos.length - 1));
      if (clamped !== activeIndex && pageHeight > 0) {
        listRef.current?.scrollToIndex({ index: clamped, animated: true });
      }
    },
    [activeIndex, videos.length, pageHeight],
  );

  // Deep-link: jump to `?v` once the list and layout are ready.
  useEffect(() => {
    if (videoId == null || pageHeight <= 0) return;
    const index = videos.findIndex((video) => Number(video.id) === videoId);
    if (index >= 0 && index !== activeIndex) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot deep link
      setActiveIndex(index);
      listRef.current?.scrollToIndex({ index, animated: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot deep link
  }, [videos, videoId, pageHeight]);

  // Web keyboard: ArrowUp / ArrowDown change video.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [activeIndex, scrollToIndex]);

  const renderItem = ({ item, index }: { item: RunwayVideo; index: number }) => {
    const store = resolveStoreForVideo(item, stores);
    return (
      <VideoRow
        video={item}
        isActive={index === activeIndex}
        player={pool.playerFor(mediaUrl(item.url))}
        pageHeight={pageHeight}
        shouldAutoplay={shouldAutoplay}
        liked={isRunwayLikedBy(item.likes, userId)}
        likePending={likePending(item.id)}
        storeName={store?.name ?? null}
        storeLogo={store?.logo ?? null}
        onLike={handleLike}
        onComment={handleComment}
        onShare={handleShare}
        onNext={handleNext}
      />
    );
  };

  const offline = isConnected === false;

  if (query.isLoading) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.runway} />
        <RunwaySkeleton />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.runway} />
        {offline ? (
          <OfflineState onRetry={() => void query.refetch()} />
        ) : (
          <ErrorState onRetry={() => void query.refetch()} />
        )}
      </View>
    );
  }

  if (videos.length === 0) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.runway} />
        <EmptyState
          title="No videos yet"
          hint="Runway videos will appear here once they have been added."
        />
      </View>
    );
  }

  return (
    <View
      className="flex-1 bg-canvas"
      onLayout={onLayout}
      accessibilityLabel="Runway feed"
    >
      <DocumentTitle title={title} />
      {pageHeight > 0 ? (
        <FlatList
          ref={listRef}
          data={videos}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          pagingEnabled
          snapToInterval={pageHeight}
          decelerationRate="fast"
          getItemLayout={(_, index) => ({
            length: pageHeight,
            offset: pageHeight * index,
            index,
          })}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          windowSize={3}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(
              event.nativeEvent.contentOffset.y / pageHeight,
            );
            if (index !== activeIndex) setActiveIndex(index);
          }}
        />
      ) : null}

      {/* Runway header shortcut to playback settings. */}
      <View
        pointerEvents="box-none"
        className="absolute right-12 top-8"
      >
        <IconButton
          icon="settings-outline"
          label="Playback settings"
          onPress={() => router.push('/settings')}
        />
      </View>

      {commentVideo ? (
        <CommentsSheet
          video={commentVideo}
          signedIn={signedIn}
          onClose={() => setCommentVideoId(null)}
          onRequireAuth={() => {
            router.push(requireAuth('/runway' as Href, false, runwayHref));
            setCommentVideoId(null);
          }}
        />
      ) : null}
    </View>
  );
}

function RunwaySkeleton() {
  return (
    <View className="flex-1 bg-scrim p-16">
      <Skeleton shape="text" lines={3} />
    </View>
  );
}

