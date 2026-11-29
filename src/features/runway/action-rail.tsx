import { Pressable, View } from 'react-native';

import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export interface ActionRailProps {
  liked: boolean;
  likePending: boolean;
  likesCount: number;
  commentsCount: number;
  muted: boolean;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onToggleMute: () => void;
}

interface RailActionProps {
  icon: IconName;
  activeIcon?: IconName;
  active?: boolean;
  label: string;
  count?: number;
  onPress: () => void;
  disabled?: boolean;
}

function RailAction({
  icon,
  activeIcon,
  active = false,
  label,
  count,
  onPress,
  disabled = false,
}: RailActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      className={`items-center justify-center gap-4 ${focusRing}`}
      style={{ minWidth: TOUCH_TARGET, minHeight: TOUCH_TARGET }}
    >
      <Icon
        name={active && activeIcon ? activeIcon : icon}
        size={28}
        color={disabled ? 'fg-disabled' : 'on-scrim'}
        aria-hidden
      />
      {count !== undefined ? (
        <Text variant="caption" color="on-scrim" maxFontSizeMultiplier={1.3}>
          {count}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function ActionRail({
  liked,
  likePending,
  likesCount,
  commentsCount,
  muted,
  onLike,
  onComment,
  onShare,
  onToggleMute,
}: ActionRailProps) {
  return (
    <View className="items-center gap-12">
      <RailAction
        icon="heart-outline"
        activeIcon="heart"
        active={liked}
        label={liked ? 'Liked' : `Like, ${likesCount} likes`}
        count={likesCount}
        onPress={onLike}
        disabled={likePending}
      />
      <RailAction
        icon="chatbubble-outline"
        label={`Comment, ${commentsCount} comments`}
        count={commentsCount}
        onPress={onComment}
      />
      <RailAction icon="share-outline" label="Share" onPress={onShare} />
      <RailAction
        icon={muted ? 'volume-mute' : 'volume-high'}
        label={muted ? 'Unmute' : 'Mute'}
        onPress={onToggleMute}
      />
    </View>
  );
}
