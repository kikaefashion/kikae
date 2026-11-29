import { router } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';

import type { ProductCategory } from '@/api/endpoints/categories';
import { focusRing } from '@/components/ui/constants';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';

import { discoverHref } from './use-discover-params';

interface BrowseTreeProps {
  categories: ProductCategory[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

/** Category drill-down root: a virtualized list keyed by id (names repeat). */
export function BrowseTree({
  categories,
  isLoading,
  isError,
  refetch,
}: BrowseTreeProps) {
  if (isLoading) return <BrowseSkeleton />;
  if (isError) return <ErrorState onRetry={() => void refetch()} />;
  if (categories.length === 0) {
    return (
      <EmptyState
        title="No categories found"
        hint="Check back soon for new categories."
      />
    );
  }

  return (
    <FlatList
      data={categories}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={{ padding: 16, gap: 8 }}
      ListHeaderComponent={
        <Text
          variant="headline"
          color="fg"
          accessibilityRole="header"
          className="mb-8"
        >
          Browse categories
        </Text>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Browse ${item.name}`}
          onPress={() => router.push(discoverHref({ category: String(item.id) }))}
          className={`flex-row items-center justify-between rounded-md border border-line bg-surface px-16 py-12 ${focusRing}`}
        >
          <Text variant="subhead" color="fg" numberOfLines={1} className="shrink">
            {item.name}
          </Text>
          <Text variant="caption" color="fg-muted" numberOfLines={1} className="ml-8">
            {item.subcategories?.length
              ? `${item.subcategories.length}`
              : 'Browse'}
          </Text>
        </Pressable>
      )}
    />
  );
}

function BrowseSkeleton() {
  return (
    <View className="gap-8 px-16 pt-16">
      <Skeleton shape="section-header" />
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-48 rounded-md" />
      ))}
    </View>
  );
}
