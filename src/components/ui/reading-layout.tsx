import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Reading template: legal and fashion-news content centers at 720 (layout-system.md §4). */
const READING_MAX_WIDTH = 720;

export interface ReadingLayoutProps {
  children: ReactNode;
}

/**
 * Scrollable reading surface: page margins + bottom safe-area inset, with the
 * content centered at a 720 max width. The screen's `ScreenHeader` supplies the
 * top inset and back button.
 */
export function ReadingLayout({ children }: ReadingLayoutProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: READING_MAX_WIDTH,
          alignSelf: 'center',
          paddingVertical: 16,
          gap: 16,
        }}
      >
        {children}
      </View>
    </ScrollView>
  );
}
