import { Redirect, router, type Href } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { useOrders } from '@/api/queries/use-orders';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { InlineBanner } from '@/components/ui/inline-banner';
import { OfflineState, useConnectivity } from '@/components/ui/offline-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth } from '@/features/auth/require-auth';
import { useSessionStatus, useUserId } from '@/session/session-store';

import { OrderRow } from './order-row';
import { newestFirst, ORDERS_PAGE_SIZE, visibleOrders } from './selectors';

function OrdersSkeleton() {
  return (
    <View className="gap-12 p-16">
      <Skeleton shape="row" />
      <Skeleton shape="row" />
      <Skeleton shape="row" />
    </View>
  );
}

export function OrdersScreen() {
  const status = useSessionStatus();
  const userId = useUserId();
  const connectivity = useConnectivity();
  const orders = useOrders();
  const [visibleCount, setVisibleCount] = useState(ORDERS_PAGE_SIZE);
  const [refreshing, setRefreshing] = useState(false);

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.orders} />
        <ScreenHeader title="Orders" />
        <OrdersSkeleton />
      </View>
    );
  }

  if (status !== 'signedIn') {
    return <Redirect href={requireAuth('/orders' as Href, false, '/orders')} />;
  }

  const offline = connectivity.isConnected === false;
  const list = newestFirst(orders.data ?? []);

  if (userId === null || orders.isLoading) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.orders} />
        <ScreenHeader title="Orders" />
        <OrdersSkeleton />
      </View>
    );
  }

  if (orders.isError && list.length === 0) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.orders} />
        <ScreenHeader title="Orders" />
        {offline ? (
          <OfflineState onRetry={() => void orders.refetch()} />
        ) : (
          <ErrorState onRetry={() => void orders.refetch()} />
        )}
      </View>
    );
  }

  if (list.length === 0) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.orders} />
        <ScreenHeader title="Orders" />
        <EmptyState
          title="No orders yet"
          hint="Your orders will appear here after you check out."
          actionLabel="Browse Home"
          onActionPress={() => router.push('/' as Href)}
        />
      </View>
    );
  }

  const shown = visibleOrders(list, visibleCount);
  const hasMore = shown.length < list.length;

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.orders} />
      <ScreenHeader title="Orders" />
      <FlatList
        data={shown}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <OrderRow order={item} />}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          await orders.refetch();
          setRefreshing(false);
        }}
        ListHeaderComponent={
          offline ? (
            <InlineBanner
              status="offline"
              label="You're offline — showing saved orders"
              actionLabel="Retry"
              onActionPress={() => void orders.refetch()}
            />
          ) : orders.isError ? (
            <InlineBanner
              status="error"
              label="Couldn't refresh. Showing saved orders."
              actionLabel="Retry"
              onActionPress={() => void orders.refetch()}
            />
          ) : undefined
        }
        ListFooterComponent={
          <View className="items-center py-8">
            {hasMore ? (
              <Button
                variant="secondary"
                size="sm"
                onPress={() =>
                  setVisibleCount((count) => count + ORDERS_PAGE_SIZE)
                }
              >
                Load more
              </Button>
            ) : (
              <Text variant="footnote" color="fg-muted">
                {`You're all caught up`}
              </Text>
            )}
          </View>
        }
      />
    </View>
  );
}
