import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { VideoPlayer } from 'expo-video';

/** Thin playback progress bar driven by the player's `timeUpdate` event. */
export function ProgressBar({ player }: { player: VideoPlayer | null }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!player) return;
    const update = () => {
      const duration = player.duration;
      if (duration > 0) {
        setProgress(Math.min(1, player.currentTime / duration));
      }
    };
    update();
    const subscription = player.addListener('timeUpdate', update);
    return () => subscription.remove();
  }, [player]);

  return (
    <View className="h-4 w-full overflow-hidden rounded-full bg-scrim">
      <View
        className="h-full bg-on-scrim"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
    </View>
  );
}
