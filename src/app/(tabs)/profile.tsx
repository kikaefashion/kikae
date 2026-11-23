import { Link, type Href } from 'expo-router';
import { Pressable } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { ScreenLayout } from '@/components/navigation/screen-layout';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';

export default function ProfileScreen() {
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
        <Link href={'/orders' as Href} asChild>
          <Pressable
            accessibilityRole="link"
            className="flex-row items-center justify-between rounded-lg border border-line bg-surface p-16"
          >
            <Text variant="callout" color="fg">
              My orders
            </Text>
            <Icon
              name="chevron-forward"
              size={20}
              color="icon-muted"
              aria-hidden
            />
          </Pressable>
        </Link>
      </ScreenLayout>
    </>
  );
}
