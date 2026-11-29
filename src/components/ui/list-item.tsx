import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { clsx } from 'tailwind-variants';

import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export interface ListItemProps {
  /** Optional leading icon (muted). */
  icon?: IconName;
  label: string;
  onPress?: () => void;
  /** Optional trailing node; defaults to a chevron when tappable. */
  right?: ReactNode;
  accessibilityLabel?: string;
}

/**
 * Single-column row (components.md §6): icon + label + chevron. A labelled
 * `role="button"` with a 44px target and focus ring when tappable.
 */
export function ListItem({
  icon,
  label,
  onPress,
  right,
  accessibilityLabel,
}: ListItemProps) {
  const tappable = typeof onPress === 'function';

  return (
    <Pressable
      accessibilityRole={tappable ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !tappable }}
      disabled={!tappable}
      onPress={onPress}
      className={clsx(
        'flex-row items-center gap-12 px-16 py-12',
        tappable && focusRing,
      )}
      style={({ pressed }) => [
        { minHeight: TOUCH_TARGET },
        pressed && tappable ? { opacity: 0.7 } : null,
      ]}
    >
      {icon ? (
        <Icon name={icon} size={20} color="icon-muted" aria-hidden />
      ) : null}
      <Text variant="body" color="fg" className="flex-1">
        {label}
      </Text>
      {right ??
        (tappable ? (
          <Icon
            name="chevron-forward"
            size={20}
            color="icon-muted"
            aria-hidden
          />
        ) : null)}
    </Pressable>
  );
}
