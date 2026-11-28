import { useRouter, type Href } from 'expo-router';
import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { ScreenLayout } from '@/components/navigation/screen-layout';
import { type IconName } from '@/components/ui/icon';
import { ListItem } from '@/components/ui/list-item';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';

const LINKS: readonly {
  label: string;
  icon: IconName;
  href: string;
}[] = [
  { label: 'My orders', icon: 'receipt-outline', href: '/orders' },
  { label: 'Settings', icon: 'settings-outline', href: '/settings' },
  { label: 'Fashion news', icon: 'newspaper-outline', href: '/news' },
  { label: 'Help & support', icon: 'help-circle-outline', href: '/help' },
];

export default function ProfileScreen() {
  const router = useRouter();

  return (
    <>
      <DocumentTitle title={PAGE_TITLES.profile} />
      <ScreenLayout>
        <Text
          variant="title-1"
          color="fg"
          accessibilityRole="header"
          className="mb-16"
        >
          {PAGE_TITLES.profile}
        </Text>
        <View className="overflow-hidden rounded-lg border border-line bg-surface">
          {LINKS.map((link, index) => (
            <View key={link.href}>
              <ListItem
                icon={link.icon}
                label={link.label}
                onPress={() => router.push(link.href as Href)}
              />
              {index < LINKS.length - 1 ? (
                <View className="ml-48 border-b border-line" />
              ) : null}
            </View>
          ))}
        </View>
      </ScreenLayout>
    </>
  );
}

