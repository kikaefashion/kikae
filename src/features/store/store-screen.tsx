import { router, useLocalSearchParams, usePathname, type Href } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import type { UseQueryResult } from '@tanstack/react-query';

import type { StoreDetail, StoreProduct } from '@/api/endpoints/stores';
import { getUserId } from '@/api/identity';
import { useCurrentUser } from '@/api/queries/use-current-user';
import {
  useStore,
  useStoreFollowers,
  useStoreLikes,
  useStoreProducts,
} from '@/api/queries/use-store';
import { DocumentTitle } from '@/components/document-title';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { Image } from '@/components/ui/image';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MakeupServiceCard } from '@/components/ui/makeup-service-card';
import {
  OfflineState,
  useConnectivity,
} from '@/components/ui/offline-state';
import { ProductCard } from '@/components/ui/product-card';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { capabilities } from '@/config/capabilities';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth, resolveHeartAction } from '@/features/auth/require-auth';
import { StoreRunwayTab } from '@/features/runway/store-runway-tab';
import {
  isStoreOwnerByStoreId,
  resolveActiveTab,
  STORE_TABS,
  StoreTabs,
  visibleStoreTabs,
  type StoreTab,
} from '@/features/stores/store-tabs';
import { useSessionStatus } from '@/session/session-store';
import { useColumnCount } from '@/utils/layout';
import { mediaUrl } from '@/utils/media-url';

import {
  formatStorePhone,
  isFollowingStore,
  splitStoreProducts,
  toCardProduct,
  toMakeupCardService,
} from './selectors';
import { useFollowStore } from './use-follow-store';

/** Storefront (`/store/[id]`): header (cover/avatar/stats/contact) + tab strip. */
export function StoreScreen() {
  const { id, tab } = useLocalSearchParams<{ id?: string; tab?: string }>();
  const storeId = id ?? null;
  const store = useStore(storeId);
  const products = useStoreProducts(storeId);
  const followers = useStoreFollowers(storeId);
  const likes = useStoreLikes(storeId);
  const { isConnected } = useConnectivity();
  const offline = isConnected === false;
  const status = useSessionStatus();
  const userId = getUserId();
  const pathname = usePathname();
  const user = useCurrentUser({ enabled: status === 'signedIn' });

  const storeData = store.data;
  const followersList = followers.data ?? [];
  const likesCount = (likes.data ?? []).length;
  const isFollowing = isFollowingStore(followersList, userId);
  const follow = useFollowStore(storeId, userId, isFollowing);

  const isStoreOwner =
    userId != null &&
    storeData?.user_id != null &&
    String(storeData.user_id) === String(userId);

  const isOwner = isStoreOwnerByStoreId(user.data, storeId);
  const visibleTabs = visibleStoreTabs(STORE_TABS, capabilities, isOwner);
  const activeTab = resolveActiveTab(tab, visibleTabs);

  const onSelectTab = useCallback(
    (next: StoreTab) => {
      if (next.id === activeTab.id || storeId == null) return;
      // Replace (not push) so Back leaves the store instead of stepping back
      // through each tab.
      router.replace(`/store/${storeId}?tab=${next.param}` as Href);
    },
    [activeTab.id, storeId],
  );

  const onFollowPress = () => {
    if (storeId == null) return;
    const action = resolveHeartAction(status);
    if (action === 'wait') return;
    if (action === 'login') {
      router.push(requireAuth(`/store/${storeId}` as Href, false, pathname));
      return;
    }
    follow.mutate();
  };

  const content = (() => {
    if (store.isLoading) return <StoreSkeleton />;
    if (offline) return <OfflineState onRetry={() => void store.refetch()} />;
    if (store.isError) return <ErrorState onRetry={() => void store.refetch()} />;
    if (storeData == null) {
      return (
        <EmptyState title="Store unavailable" hint="This store can't be found." />
      );
    }
    return (
      <StorefrontContent
        store={storeData}
        products={products}
        likesCount={likesCount}
        followersCount={followersList.length}
        isFollowing={isFollowing}
        followPending={follow.isPending}
        showFollow={!isStoreOwner}
        onFollowPress={onFollowPress}
        tabs={visibleTabs}
        activeTab={activeTab}
        onSelectTab={onSelectTab}
      />
    );
  })();

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={storeData?.name ?? PAGE_TITLES.store} />
      <ScreenHeader />
      {content}
    </View>
  );
}

interface StorefrontContentProps {
  store: StoreDetail;
  products: UseQueryResult<StoreProduct[], Error>;
  likesCount: number;
  followersCount: number;
  isFollowing: boolean;
  followPending: boolean;
  showFollow: boolean;
  onFollowPress: () => void;
  tabs: readonly StoreTab[];
  activeTab: StoreTab;
  onSelectTab: (tab: StoreTab) => void;
}

function StorefrontContent({
  store,
  products,
  likesCount,
  followersCount,
  isFollowing,
  followPending,
  showFollow,
  onFollowPress,
  tabs,
  activeTab,
  onSelectTab,
}: StorefrontContentProps) {
  const columns = useColumnCount();
  const { products: productItems, makeup: makeupItems } = splitStoreProducts(
    products.data ?? [],
  );
  const isMakeup = activeTab.id === 'makeup';
  const isRunway = activeTab.id === 'runway';
  const activeItems = isMakeup ? makeupItems : productItems;

  const header = (
    <View className="gap-16">
      <StoreHero
        store={store}
        likesCount={likesCount}
        followersCount={followersCount}
        isFollowing={isFollowing}
        followPending={followPending}
        showFollow={showFollow}
        onFollowPress={onFollowPress}
      />
      <StoreTabs tabs={tabs} activeId={activeTab.id} onSelect={onSelectTab} />
      {!isRunway && products.isError ? (
        <InlineBanner
          status="error"
          label="Couldn't load products."
          actionLabel="Retry"
          onActionPress={() => void products.refetch()}
        />
      ) : null}
    </View>
  );

  if (isRunway) {
    return (
      <ScrollView
        className="flex-1 bg-canvas"
        accessibilityLabel="Runway tab content"
        contentContainerStyle={{ padding: 16, gap: 16 }}
      >
        {header}
        <StoreRunwayTab storeId={store.id} active />
      </ScrollView>
    );
  }

  return (
    <FlatList
      key={`store-products-${columns}`}
      role="tabpanel"
      accessibilityLabel={`${activeTab.label} tab content`}
      data={activeItems}
      numColumns={columns}
      keyExtractor={(product) => String(product.id)}
      columnWrapperStyle={columns > 1 ? { gap: 16 } : undefined}
      contentContainerStyle={{ padding: 16, gap: 16 }}
      ListHeaderComponent={header}
      ListEmptyComponent={
        products.isLoading ? (
          <ProductsSkeleton columns={columns} />
        ) : products.isError ? undefined : (
          <EmptyState
            title={isMakeup ? 'No makeup services yet' : 'No products yet'}
            hint={
              isMakeup
                ? "This store hasn't listed any makeup services."
                : "This store hasn't listed any products."
            }
          />
        )
      }
      renderItem={({ item }) =>
        isMakeup ? (
          <MakeupServiceCard service={toMakeupCardService(item)} />
        ) : (
          <ProductCard product={toCardProduct(item)} hideLike />
        )
      }
    />
  );
}

interface StoreHeroProps {
  store: StoreDetail;
  likesCount: number;
  followersCount: number;
  isFollowing: boolean;
  followPending: boolean;
  showFollow: boolean;
  onFollowPress: () => void;
}

function StoreHero({
  store,
  likesCount,
  followersCount,
  isFollowing,
  followPending,
  showFollow,
  onFollowPress,
}: StoreHeroProps) {
  const coverUrl = mediaUrl(store.logo);
  const avatarUrl = mediaUrl(store.primary_media ?? store.logo) ?? undefined;
  const phone = formatStorePhone(store.phone);
  const address = store.address;

  return (
    <View className="gap-16">
      <Image
        source={coverUrl}
        alt={store.name}
        contentFit="cover"
        className="w-full rounded-lg"
        style={{ height: 160 }}
      />

      <View
        className="flex-row items-end justify-between"
        style={{ marginTop: -40 }}
      >
        <Avatar size={96} name={store.name} imageUrl={avatarUrl} />
        {showFollow ? (
          <Button
            variant="secondary"
            size="sm"
            loading={followPending}
            onPress={onFollowPress}
          >
            {isFollowing ? 'Following' : 'Follow'}
          </Button>
        ) : null}
      </View>

      <View className="gap-8">
        <Text variant="title-1" color="fg" accessibilityRole="header">
          {store.name}
        </Text>
        {store.description ? (
          <Text variant="callout" color="fg-muted">
            {store.description}
          </Text>
        ) : null}
      </View>

      <View className="flex-row flex-wrap gap-x-16 gap-y-8">
        <Stat value={likesCount} label="Wishes" />
        <Stat value={store.views} label="Views" />
        <Stat value={followersCount} label="Followers" />
      </View>

      {phone || address ? (
        <View className="gap-8">
          {phone ? (
            <View className="flex-row items-center gap-8">
              <Icon name="call-outline" size={16} color="icon-muted" aria-hidden />
              <Text variant="callout" color="fg">
                {phone}
              </Text>
            </View>
          ) : null}
          {address ? (
            <View className="flex-row items-center gap-8">
              <Icon
                name="location-outline"
                size={16}
                color="icon-muted"
                aria-hidden
              />
              <Text variant="callout" color="fg" className="flex-1">
                {address}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-row items-baseline gap-4">
      <Text variant="subhead" color="fg" weight="bold">
        {value}
      </Text>
      <Text variant="caption" color="fg-muted">
        {label}
      </Text>
    </View>
  );
}

function StoreSkeleton() {
  return (
    <View className="gap-16 p-16">
      <Skeleton shape="banner" />
      <Skeleton shape="text" lines={1} />
      <Skeleton shape="text" lines={3} />
    </View>
  );
}

function ProductsSkeleton({ columns }: { columns: number }) {
  return (
    <View className="gap-16" style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from({ length: columns * 2 }).map((_, index) => (
        <View key={index} style={{ width: `${100 / columns}%` }}>
          <Skeleton shape="card" />
        </View>
      ))}
    </View>
  );
}
