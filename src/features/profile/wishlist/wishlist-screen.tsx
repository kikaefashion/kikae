import { Redirect, router, type Href } from 'expo-router';
import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { EmptyState } from '@/components/ui/empty-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth } from '@/features/auth/require-auth';
import { useSessionStatus } from '@/session/session-store';

/**
 * Wishlist is hidden behind `wishlistEnabled: false` (the Profile row is not
 * rendered), so this route has no data fetch — the backend has no liked-products
 * endpoint yet (`liked_by_me` pending).
 */
export function WishlistScreen() {
  const status = useSessionStatus();

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.wishlist} />
        <ScreenHeader title="Wishlist" />
      </View>
    );
  }

  if (status !== 'signedIn') {
    return (
      <Redirect href={requireAuth('/wishlist' as Href, false, '/wishlist')} />
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.wishlist} />
      <ScreenHeader title="Wishlist" />
      <EmptyState
        title="Nothing saved yet"
        hint="Tap the heart on any product to save it here for later."
        actionLabel="Home"
        onActionPress={() => router.push('/' as Href)}
      />
    </View>
  );
}
