import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useCurrentUser } from '@/api/queries/use-current-user';
import { DocumentTitle } from '@/components/document-title';
import { ScreenLayout } from '@/components/navigation/screen-layout';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { InlineBanner } from '@/components/ui/inline-banner';
import { type IconName } from '@/components/ui/icon';
import { ListItem } from '@/components/ui/list-item';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { capabilities } from '@/config/capabilities';
import { PAGE_TITLES } from '@/config/titles';
import { logout } from '@/session/logout';
import { useSessionStatus } from '@/session/session-store';
import { mediaUrl } from '@/utils/media-url';

import { consumeAccountDeleted } from './account-deleted';

interface LinkRow {
  label: string;
  icon: IconName;
  href: string;
}

const PUBLIC_LINKS: LinkRow[] = [
  { label: 'Fashion news', icon: 'newspaper-outline', href: '/news' },
  { label: 'Help & support', icon: 'help-circle-outline', href: '/help' },
  { label: 'Settings', icon: 'settings-outline', href: '/settings' },
];

function Links({ rows }: { rows: LinkRow[] }) {
  return (
    <View className="overflow-hidden rounded-lg border border-line bg-surface">
      {rows.map((row, index) => (
        <View key={row.label}>
          <ListItem
            icon={row.icon}
            label={row.label}
            onPress={() => router.push(row.href as Href)}
          />
          {index < rows.length - 1 ? (
            <View className="ml-48 border-b border-line" />
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function ProfileScreen() {
  const signedIn = useSessionStatus() === 'signedIn';
  const user = useCurrentUser({ enabled: signedIn });
  const queryClient = useQueryClient();
  const [deletedBanner] = useState(() => consumeAccountDeleted());

  const handleLogout = async () => {
    await logout(queryClient);
    router.replace('/profile' as Href);
  };

  const accountLinks: LinkRow[] = user.data
    ? [
        { label: 'My orders', icon: 'receipt-outline', href: '/orders' },
        ...(capabilities.wishlistEnabled
          ? ([
              { label: 'Wishlist', icon: 'heart-outline', href: '/wishlist' },
            ] as LinkRow[])
          : []),
        { label: 'Addresses', icon: 'location-outline', href: '/addresses' },
        {
          label: 'Account details',
          icon: 'person-circle-outline',
          href: '/account',
        },
        { label: 'Settings', icon: 'settings-outline', href: '/settings' },
        { label: 'Fashion news', icon: 'newspaper-outline', href: '/news' },
        {
          label: 'Help & support',
          icon: 'help-circle-outline',
          href: '/help',
        },
        ...(user.data.usertype?.store_id
          ? ([
              {
                label: 'My store',
                icon: 'storefront-outline',
                href: `/store/${user.data.usertype.store_id}`,
              },
            ] as LinkRow[])
          : []),
      ]
    : [];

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

        {deletedBanner ? (
          <View className="mb-16">
            <InlineBanner status="info" label="Your account has been deleted." />
          </View>
        ) : null}

        {!signedIn ? (
          <View className="gap-16">
            <View className="gap-8 rounded-lg border border-line bg-surface p-16">
              <Text variant="headline" color="fg">
                You&apos;re not signed in
              </Text>
              <Button onPress={() => router.push('/login' as Href)}>
                Log in
              </Button>
              <Button
                variant="secondary"
                onPress={() => router.push('/register' as Href)}
              >
                Create account
              </Button>
            </View>
            <Links rows={PUBLIC_LINKS} />
          </View>
        ) : null}

        {signedIn && user.isLoading ? (
          <View className="gap-12">
            <Skeleton shape="row" />
            <Skeleton shape="row" />
            <Skeleton shape="row" />
          </View>
        ) : null}

        {signedIn && user.isError ? (
          <ErrorState onRetry={() => void user.refetch()} />
        ) : null}

        {signedIn && user.data ? (
          <View className="gap-16">
            <View className="items-center gap-8">
              <Avatar
                size={96}
                name={`${user.data.fname} ${user.data.lname}`}
                imageUrl={mediaUrl(user.data.profilePic) ?? undefined}
              />
              <Text variant="title-2" color="fg" className="text-center">
                {`${user.data.fname} ${user.data.lname}`}
              </Text>
              <Text variant="callout" color="fg-muted">
                {user.data.email}
              </Text>
            </View>

            <Links rows={accountLinks} />

            <View className="overflow-hidden rounded-lg border border-line bg-surface">
              <ListItem
                icon="log-out-outline"
                label="Log out"
                onPress={() => void handleLogout()}
              />
            </View>
          </View>
        ) : null}
      </ScreenLayout>
    </>
  );
}
