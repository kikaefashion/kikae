import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { VideoView, type VideoPlayer } from 'expo-video';
import { Link, type Href } from 'expo-router';

import type { RunwayVideo } from '@/api/endpoints/runway';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { mediaUrl } from '@/utils/media-url';

import { ActionRail } from './action-rail';
import { LikeBurst } from './like-burst';
import { ProgressBar } from './progress-bar';
import { ShopRow } from './shop-row';
import { initialMuted, rememberMuted } from './session-audio';
import { usePlaybackGate } from './use-playback-gate';

export interface VideoRowProps {
  video: RunwayVideo;
  isActive: boolean;
  player: VideoPlayer | null;
  pageHeight: number;
  shouldAutoplay: boolean;
  liked: boolean;
  likePending: boolean;
  storeName: string | null;
  storeLogo: string | null;
  onLike: (video: RunwayVideo) => void;
  onComment: (video: RunwayVideo) => void;
  onShare: (video: RunwayVideo) => void;
  onNext: () => void;
}

export const VideoRow = memo(function VideoRow({
  video,
  isActive,
  player,
  pageHeight,
  shouldAutoplay,
  liked,
  likePending,
  storeName,
  storeLogo,
  onLike,
  onComment,
  onShare,
  onNext,
}: VideoRowProps) {
  const { focused, appActive, hidden } = usePlaybackGate();
  const [muted, setMuted] = useState(initialMuted);
  const [status, setStatus] = useState<string>(player?.status ?? 'idle');
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [userInitiated, setUserInitiated] = useState(false);
  const [burst, setBurst] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const lastTap = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const source = mediaUrl(video.url);

  useEffect(() => {
    if (!player) return;
    setStatus(player.status);
    const subscription = player.addListener('statusChange', (event) =>
      setStatus(event.status),
    );
    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    if (player) player.muted = muted;
  }, [player, muted]);

  const ready = status === 'readyToPlay';
  const errored = status === 'error';
  const shouldPlay =
    isActive &&
    ready &&
    !manuallyPaused &&
    (shouldAutoplay || userInitiated) &&
    focused &&
    appActive &&
    !hidden;

  useEffect(() => {
    if (!player) return;
    if (shouldPlay) player.play();
    else player.pause();
  }, [player, shouldPlay]);

  const togglePlay = useCallback(() => {
    if (shouldPlay) {
      setManuallyPaused(true);
    } else {
      setManuallyPaused(false);
      setUserInitiated(true);
    }
  }, [shouldPlay]);

  const onPress = useCallback(() => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      if (singleTapTimer.current) clearTimeout(singleTapTimer.current);
      singleTapTimer.current = null;
      setBurst((value) => value + 1);
      if (!liked && !likePending) onLike(video);
    } else {
      lastTap.current = now;
      singleTapTimer.current = setTimeout(() => {
        singleTapTimer.current = null;
        togglePlay();
      }, 300);
    }
  }, [liked, likePending, onLike, togglePlay, video]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    rememberMuted(next);
  }, [muted]);

  const retry = () => {
    if (!player || !source) return;
    setStatus('idle');
    player.replace(source);
    setManuallyPaused(false);
    setUserInitiated(true);
  };

  // Web keyboard shortcuts (active row only).
  useEffect(() => {
    if (!isActive || Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    const handler = (event: KeyboardEvent) => {
      if (event.key === ' ') {
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        toggleMute();
      } else if (event.key === 'l' || event.key === 'L') {
        event.preventDefault();
        if (!liked && !likePending) onLike(video);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isActive, liked, likePending, onLike, togglePlay, toggleMute, video]);

  return (
    <View style={{ height: pageHeight, width: '100%' }}>
      {player ? (
        <VideoView
          player={player}
          contentFit="cover"
          nativeControls={false}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Video: ${video.title}`}
        className="flex-1"
      />

      {/* Error state */}
      {errored ? (
        <View className="absolute inset-0 items-center justify-center bg-scrim p-24">
          <Text variant="headline" color="on-scrim">
            Couldn&apos;t play this video
          </Text>
          <View className="mt-16 flex-row gap-8">
            <Button variant="secondary" onPress={retry}>
              Retry
            </Button>
            <Button variant="secondary" onPress={onNext}>
              Next
            </Button>
          </View>
        </View>
      ) : null}

      {/* Bottom info (solid scrim, non-interactive except links). */}
      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 bottom-0 px-16 pb-16"
      >
        <View className="gap-12 rounded-lg bg-scrim p-16">
          {storeName ? (
            <Link href={`/store/${video.store_id}` as Href} asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Store: ${storeName}`}
                className="flex-row items-center gap-8 self-start"
              >
                <Avatar
                  size={40}
                  name={storeName}
                  imageUrl={storeLogo ?? undefined}
                />
                <Text variant="subhead" color="on-scrim" weight="medium">
                  {storeName}
                </Text>
              </Pressable>
            </Link>
          ) : null}
          <Text variant="title-3" color="on-scrim" numberOfLines={2}>
            {video.title}
          </Text>
          {video.description ? (
            <View className="gap-4">
              <Text
                variant="callout"
                color="on-scrim"
                numberOfLines={expanded ? undefined : 2}
              >
                {video.description}
              </Text>
              <Pressable
                onPress={() => setExpanded((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={expanded ? 'Show less' : 'Show more'}
                className="self-start"
              >
                <Text variant="footnote" color="on-scrim" weight="medium">
                  {expanded ? 'Show less' : 'Show more'}
                </Text>
              </Pressable>
            </View>
          ) : null}
          <ShopRow products={video.products} />
          <ProgressBar player={player} />
        </View>
      </View>

      {/* Right action rail. */}
      <View pointerEvents="box-none" className="absolute bottom-24 right-12">
        <ActionRail
          liked={liked}
          likePending={likePending}
          likesCount={video.likes_count}
          commentsCount={video.comments_count}
          muted={muted}
          onLike={() => onLike(video)}
          onComment={() => onComment(video)}
          onShare={() => onShare(video)}
          onToggleMute={toggleMute}
        />
      </View>

      {/* Center play/pause control (WCAG 2.2.2). */}
      {ready && !errored ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-0 items-center justify-center"
        >
          <Pressable
            onPress={togglePlay}
            accessibilityRole="button"
            accessibilityLabel={shouldPlay ? 'Pause' : 'Play'}
            className="items-center justify-center rounded-full bg-scrim"
            style={{ width: 64, height: 64 }}
          >
            <Icon
              name={shouldPlay ? 'pause' : 'play'}
              size={32}
              color="on-scrim"
              aria-hidden
            />
          </Pressable>
        </View>
      ) : null}

      {/* Double-tap heart. */}
      <View
        pointerEvents="box-none"
        className="absolute inset-0 items-center justify-center"
      >
        <LikeBurst trigger={burst} />
      </View>
    </View>
  );
});
