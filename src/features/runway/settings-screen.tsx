import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { ListItem } from '@/components/ui/list-item';
import { Radio } from '@/components/ui/radio';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';
import { logout } from '@/session/logout';
import { useSessionStatus } from '@/session/session-store';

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
  const router = useRouter();
  const queryClient = useQueryClient();
  const signedIn = useSessionStatus() === 'signedIn';

  const openLegal = (doc: 'terms' | 'privacy') =>
    router.push(`/legal/${doc}` as Href);

  const handleLogout = async () => {
    await logout(queryClient);
    router.replace('/profile' as Href);
  };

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

        {signedIn ? (
          <View className="gap-8 pt-16">
            <Text variant="title-3" color="fg" accessibilityRole="header">
              Account
            </Text>
            <View className="overflow-hidden rounded-lg border border-line bg-surface">
              <ListItem
                icon="person-circle-outline"
                label="Account details"
                onPress={() => router.push('/account' as Href)}
              />
              <View className="ml-48 border-b border-line" />
              <ListItem
                icon="log-out-outline"
                label="Log out"
                onPress={() => void handleLogout()}
              />
            </View>
          </View>
        ) : null}

        <View className="gap-8 pt-16">
          <Text variant="title-3" color="fg" accessibilityRole="header">
            Legal
          </Text>
          <View className="overflow-hidden rounded-lg border border-line bg-surface">
            <ListItem
              icon="document-text-outline"
              label="Terms"
              onPress={() => openLegal('terms')}
            />
            <View className="ml-48 border-b border-line" />
            <ListItem
              icon="shield-checkmark-outline"
              label="Privacy"
              onPress={() => openLegal('privacy')}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
