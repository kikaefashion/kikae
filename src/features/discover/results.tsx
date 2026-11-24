import { Link, router, usePathname, type Href } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import type { ProductCategory } from '@/api/endpoints/categories';
import type { SearchData, SearchProduct } from '@/api/endpoints/search';
import { getUserId } from '@/api/identity';
import { useSessionStatus } from '@/session/session-store';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { InlineBanner } from '@/components/ui/inline-banner';
import { ProductCard } from '@/components/ui/product-card';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { resolveHeartAction, requireAuth } from '@/features/auth/require-auth';
import { isLikedBy } from '@/features/home/selectors';
import { useLikeProduct } from '@/features/home/use-like-product';
import { useColumnCount } from '@/utils/layout';
import { mediaUrl } from '@/utils/media-url';

import {
  filterByDrilldown,
  SORT_OPTIONS,
  sortProducts,
  toCardProduct,
  type SortOption,
} from './selectors';
import { discoverHref, type DiscoverParams } from './use-discover-params';

const PAGE_SIZE = 20;

interface ResultsGridProps {
  data: SearchData | undefined;
  categories: ProductCategory[];
  params: DiscoverParams;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  offline: boolean;
  isSearch: boolean;
}

export function ResultsGrid({
  data,
  categories,
  params,
  isLoading,
  isError,
  refetch,
  offline,
  isSearch,
}: ResultsGridProps) {
  const columns = useColumnCount();
  const status = useSessionStatus();
  const userId = getUserId();
  const pathname = usePathname();
  const like = useLikeProduct(userId);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (isLoading && !data) return <ResultsSkeleton columns={columns} />;
  if (isError && !data) return <ErrorState onRetry={() => void refetch()} />;
  if (!data) return null;

  const selectedCategory = categories.find(
    (category) => String(category.id) === String(params.category),
  );
  const selectedSub = selectedCategory?.subcategories?.find(
    (sub) => String(sub.id) === String(params.sub),
  );
  const selectedType = selectedSub?.productTypes?.find(
    (type) => String(type.id) === String(params.type),
  );
  const heading =
    selectedType?.name ??
    selectedSub?.name ??
    selectedCategory?.name ??
    (isSearch ? params.q : 'Results');

  const filtered = filterByDrilldown(data.products, params.sub, params.type);
  const sorted = sortProducts(filtered, params.sort);
  const visible = sorted.slice(0, visibleCount);
  const hasMore = visible.length < sorted.length;
  const fullyEmpty = sorted.length === 0 && data.stores.length === 0;
  const savingId = like.isPending ? like.variables : null;

  const onHeartPress = (product: SearchProduct) => {
    const action = resolveHeartAction(status);
    if (action === 'wait') return;
    if (action === 'login') {
      router.push(requireAuth('/discover' as Href, false, pathname));
      return;
    }
    like.mutate(product.id);
  };

  const backTarget: Href | null = isSearch
    ? null
    : params.type
      ? discoverHref({ category: params.category, sub: params.sub })
      : params.sub
        ? discoverHref({ category: params.category })
        : params.category
          ? discoverHref({})
          : null;

  const updateSort = (value: string | number) =>
    router.push(
      discoverHref({
        q: params.q || undefined,
        category: params.category,
        sub: params.sub,
        type: params.type,
        sort: value as SortOption,
      }),
    );

  const header = (
    <View className="gap-16">
      {offline ? (
        <InlineBanner
          status="offline"
          label="You're offline — showing saved results"
          actionLabel="Retry"
          onActionPress={() => void refetch()}
        />
      ) : null}
      {!offline && isError ? (
        <InlineBanner
          status="error"
          label="Couldn't refresh. Showing saved results."
          actionLabel="Retry"
          onActionPress={() => void refetch()}
        />
      ) : null}

      <View className="flex-row items-center gap-8">
        {backTarget ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.push(backTarget)}
            className={`items-center justify-center ${focusRing}`}
            style={{ minHeight: TOUCH_TARGET, minWidth: TOUCH_TARGET }}
          >
            <Icon name="arrow-back" size={24} color="icon" aria-hidden />
          </Pressable>
        ) : null}
        <Text
          variant="headline"
          color="fg"
          accessibilityRole="header"
          numberOfLines={1}
          className="flex-1"
        >
          {heading}
        </Text>
      </View>

      {selectedCategory?.subcategories?.length ? (
        <View className="gap-8">
          <Text variant="caption" color="fg-muted">
            Subcategories
          </Text>
          <FlatList
            horizontal
            data={selectedCategory.subcategories}
            keyExtractor={(sub) => String(sub.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }) => (
              <Chip
                role="category"
                label={item.name}
                selected={String(item.id) === params.sub}
                onPress={() =>
                  router.push(
                    discoverHref({
                      category: params.category,
                      sub: String(item.id),
                    }),
                  )
                }
              />
            )}
          />
        </View>
      ) : null}

      {selectedSub?.productTypes?.length ? (
        <View className="gap-8">
          <Text variant="caption" color="fg-muted">
            Product types
          </Text>
          <FlatList
            horizontal
            data={selectedSub.productTypes}
            keyExtractor={(type) => String(type.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }) => (
              <Chip
                role="category"
                label={item.name}
                selected={String(item.id) === params.type}
                onPress={() =>
                  router.push(
                    discoverHref({
                      category: params.category,
                      sub: params.sub,
                      type: String(item.id),
                    }),
                  )
                }
              />
            )}
          />
        </View>
      ) : null}

      {data.stores.length > 0 ? (
        <View className="gap-8">
          <Text variant="subhead" color="fg">
            Stores
          </Text>
          <FlatList
            horizontal
            data={data.stores}
            keyExtractor={(store) => String(store.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 16 }}
            renderItem={({ item }) => (
              <Link href={`/store/${item.id}` as Href} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Store: ${item.name}`}
                  className="items-center gap-8"
                  style={{ width: 96 }}
                >
                  <Avatar
                    size={56}
                    name={item.name}
                    imageUrl={mediaUrl(item.logo) ?? undefined}
                  />
                  <Text
                    variant="caption"
                    color="fg"
                    numberOfLines={1}
                    className="text-center"
                  >
                    {item.name}
                  </Text>
                </Pressable>
              </Link>
            )}
          />
        </View>
      ) : null}

      <Select
        label="Sort"
        value={params.sort}
        options={SORT_OPTIONS}
        onValueChange={updateSort}
      />
    </View>
  );

  return (
    <FlatList
      key={`results-${columns}`}
      data={visible}
      numColumns={columns}
      keyExtractor={(item) => String(item.id)}
      columnWrapperStyle={columns > 1 ? { gap: 16 } : undefined}
      contentContainerStyle={{ padding: 16, gap: 16 }}
      ListHeaderComponent={header}
      ListEmptyComponent={
        fullyEmpty ? (
          <EmptyState
            title={isSearch ? `No results for "${params.q}"` : 'No products found'}
            hint={
              isSearch
                ? "We couldn't find anything matching your search."
                : 'There are no products listed here yet.'
            }
            variant={isSearch ? 'no-results' : 'default'}
            actionLabel={isSearch ? 'Clear search' : undefined}
            onActionPress={
              isSearch ? () => router.push(discoverHref({})) : undefined
            }
          />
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
        <ProductCard
          product={toCardProduct(item)}
          liked={isLikedBy(item.likes, userId)}
          saving={savingId === item.id}
          onLikePress={() => onHeartPress(item)}
        />
      )}
    />
  );
}

function ResultsSkeleton({ columns }: { columns: number }) {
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