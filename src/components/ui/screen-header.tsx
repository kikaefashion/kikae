import { router, useCanGoBack, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';

export interface ScreenHeaderProps {
  /** Optional heading; omit when the screen renders its own `h1`. */
  title?: string;
  /** Optional trailing actions (e.g. a wishlist heart). */
  right?: ReactNode;
  /** Fallback back target when there is no history (deep link / refresh). */
  backHref?: Href;
}

/**
 * Slim page header: a labelled back button (previous history, else Home) and an
 * optional title and right actions. The back arrow is an `arrow-back` Ionicons
 * glyph (mirrored in RTL by the icon set).
 */
export function ScreenHeader({ title, right, backHref }: ScreenHeaderProps) {
  const canGoBack = useCanGoBack();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (canGoBack) {
      router.back();
    } else if (backHref) {
      router.replace(backHref);
    } else {
      router.replace('/' as Href);
    }
  };

  return (
    <View
      className="flex-row items-center justify-between gap-12 px-16 py-8"
      style={{ paddingTop: insets.top + 8 }}
    >
      <View className="flex-1 flex-row items-center gap-8">
        <IconButton icon="arrow-back" label="Back" onPress={handleBack} />
        {title ? (
          <Text
            variant="title-3"
            color="fg"
            numberOfLines={1}
            accessibilityRole="header"
            className="flex-1"
          >
            {title}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
