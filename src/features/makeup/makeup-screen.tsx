import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import type { ProductListItem } from '@/api/endpoints/products';
import { useProducts } from '@/api/queries/use-products';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { focusRing } from '@/components/ui/constants';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { InlineBanner } from '@/components/ui/inline-banner';
import { MakeupServiceCard } from '@/components/ui/makeup-service-card';
import {
  OfflineState,
  useConnectivity,
} from '@/components/ui/offline-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { isMakeupService } from '@/features/store/selectors';
import { useColumnCount } from '@/utils/layout';
import { mediaUrl } from '@/utils/media-url';

import { MakeupFilterSheet } from './filter-sheet';
import {
  activeMakeupFilters,
  applyMakeupFilters,
  countActiveMakeupFilters,
  EMPTY_MAKEUP_FILTERS,
  sortMakeupServices,
  type ActiveMakeupFilter,
  type MakeupFilters,
} from './filters';
import { makeupHref, useMakeupParams } from './use-makeup-params';

const PAGE_SIZE = 20;

function toCardService(product: ProductListItem) {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    imageUrl: mediaUrl(product.media[0]?.url ?? null),
  };
}

/** The Makeup tab: approved `isMakeup` services as a uniform 4:5 grid. */
export function MakeupScreen() {
  const columns = useColumnCount();
  const params = useMakeupParams();
  const query = useProducts();
  const { isConnected } = useConnectivity();
  const offline = isConnected === false;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [sheetOpen, setSheetOpen] = useState(false);

  const allServices = useMemo(
    () =>
      (query.data ?? []).filter(
        (product) =>
          product.status === 'approved' && isMakeupService(product),
      ),
    [query.data],
  );

  const services = useMemo(
    () => sortMakeupServices(applyMakeupFilters(allServices, params.filters)),
    [allServices, params.filters],
  );

  if (query.isLoading && !query.data) {
    return <MakeupSkeleton columns={columns} />;
  }

  if (query.isError && !query.data) {
    return offline ? (
      <OfflineState onRetry={() => void query.refetch()} />
    ) : (
      <ErrorState onRetry={() => void query.refetch()} />
    );
  }

  if (!query.data) return null;

  const visible = services.slice(0, visibleCount);
  const hasMore = visible.length < services.length;
  const activeCount = countActiveMakeupFilters(params.filters);
  const activeList = activeMakeupFilters(params.filters);
  const noFilteredResults = services.length === 0 && activeCount > 0;

  const commitFilters = (next: MakeupFilters) => {
    router.push(makeupHref(next));
    setSheetOpen(false);
  };

  const clearFilters = () => {
    router.push(makeupHref(EMPTY_MAKEUP_FILTERS));
    setSheetOpen(false);
  };

  const removeFilter = (key: ActiveMakeupFilter['key']) => {
    const next: MakeupFilters = { ...params.filters };
    next[key] = undefined;
    router.push(makeupHref(next));
  };

  const header = (
    <View className="gap-16">
      {offline ? (
        <InlineBanner
          status="offline"
          label="You're offline — showing saved services"
          actionLabel="Retry"
          onActionPress={() => void query.refetch()}
        />
      ) : null}
      {!offline && query.isError ? (
        <InlineBanner
          status="error"
          label="Couldn't refresh. Showing saved services."
          actionLabel="Retry"
          onActionPress={() => void query.refetch()}
        />
      ) : null}

      <Text variant="title-1" color="fg" accessibilityRole="header">
        Makeup
      </Text>

      <View className="flex-row items-end gap-8">
        <View className="flex-1">
          <Text
            variant="footnote"
            color="fg-muted"
            accessibilityLiveRegion="polite"
          >
            {services.length} {services.length === 1 ? 'service' : 'services'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            activeCount > 0 ? `Filters, ${activeCount} active` : 'Filters'
          }
          onPress={() => setSheetOpen(true)}
          className={`h-48 flex-row items-center gap-8 rounded-full border border-line-strong bg-surface px-16 ${focusRing}`}
          style={({ pressed }) =>
            pressed ? { opacity: 0.7, transform: [{ scale: 0.96 }] } : null
          }
        >
          <Icon name="options" size={20} color="icon" aria-hidden />
          <Text variant="callout" color="fg" weight="medium">
            Filters
          </Text>
          {activeCount > 0 ? <Badge count={activeCount} /> : null}
        </Pressable>
      </View>

      {activeList.length > 0 ? (
        <View className="flex-row flex-wrap items-center gap-8">
          {activeList.map((filter) => (
            <Chip
              key={filter.key}
              role="filter"
              selected
              icon="close"
              label={filter.label}
              accessibilityLabel={filter.label}
              onPress={() => removeFilter(filter.key)}
            />
          ))}
          <Button variant="text" size="sm" onPress={clearFilters}>
            Clear all
          </Button>
        </View>
      ) : null}
    </View>
  );

  return (
    <>
      <View className="flex-1 bg-canvas">
        <FlatList
          key={`makeup-${columns}`}
          data={visible}
          numColumns={columns}
          keyExtractor={(item) => String(item.id)}
          columnWrapperStyle={columns > 1 ? { gap: 16 } : undefined}
          contentContainerStyle={{ padding: 16, gap: 16 }}
          ListHeaderComponent={header}
          ListEmptyComponent={
            services.length === 0 ? (
              noFilteredResults ? (
                <EmptyState
                  title="No services match your filters"
                  hint="Try removing a filter."
                  variant="no-results"
                  actionLabel="Clear filters"
                  onActionPress={clearFilters}
                />
              ) : (
                <EmptyState
                  title="No makeup services yet"
                  hint="Makeup services will appear here once they have been added."
                />
              )
            ) : undefined
          }
          ListFooterComponent={
            hasMore ? (
              <Button
                variant="secondary"
                onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Load more
              </Button>
            ) : undefined
          }
          renderItem={({ item }) => (
            <MakeupServiceCard service={toCardService(item)} />
          )}
        />
      </View>
      {sheetOpen ? (
        <MakeupFilterSheet
          visible
          onClose={() => setSheetOpen(false)}
          filters={params.filters}
          products={allServices}
          onApply={commitFilters}
          onReset={clearFilters}
        />
      ) : null}
    </>
  );
}

function MakeupSkeleton({ columns }: { columns: number }) {
  return (
    <View
      className="gap-16 px-16 pt-16"
      style={{ flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {Array.from({ length: columns * 2 }).map((_, index) => (
        <View key={index} style={{ width: `${100 / columns}%` }}>
          <Skeleton shape="card" />
        </View>
      ))}
    </View>
  );
}

