import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { Radio } from '@/components/ui/radio';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';

import { setAutoplayMode, useAutoplayMode } from './autoplay-store';
import type { AutoplayMode } from './selectors';

const OPTIONS: readonly { value: AutoplayMode; label: string }[] = [
  { value: 'always', label: 'Always' },
  { value: 'wifi', label: 'Wi-Fi only' },
  { value: 'never', label: 'Never' },
];

/** `/settings` — the Playback section only (Profile links here later). */
export function SettingsScreen() {
  const mode = useAutoplayMode();

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.settings} />
      <ScreenHeader title="Settings" />
      <View className="gap-16 p-16">
        <Text variant="title-3" color="fg" accessibilityRole="header">
          Playback
        </Text>
        <Text variant="footnote" color="fg-muted">
          Autoplay videos in the Runway feed
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Autoplay"
          className="gap-8"
        >
          {OPTIONS.map((option) => (
            <Radio
              key={option.value}
              checked={mode === option.value}
              label={option.label}
              onValueChange={(next) => {
                if (next) void setAutoplayMode(option.value);
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
