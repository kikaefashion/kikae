import { router, usePathname, type Href } from 'expo-router';
import { FlatList, Linking, View } from 'react-native';

import { getUserId } from '@/api/identity';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { InlineBanner } from '@/components/ui/inline-banner';
import { ProductCard } from '@/components/ui/product-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { resolveHeartAction, requireAuth } from '@/features/auth/require-auth';
import { useLikeProduct } from '@/features/home/use-like-product';
import { useSessionStatus } from '@/session/session-store';
import { useColumnCount } from '@/utils/layout';

import type { ImageSearchErrorKind } from './errors';
import { toImageCardProduct, type ImageSearchProduct } from './schema';
import type { ImageSearchStatus } from './use-image-search';

interface ImageSearchResultsProps {
  status: ImageSearchStatus;
  errorKind: ImageSearchErrorKind | undefined;
  results: ImageSearchProduct[];
  previewUri: string | undefined;
  noticeVisible: boolean;
  onCancel: () => void;
  onClear: () => void;
  onRetry: () => void;
  onSearchText: () => void;
  onDismissNotice: () => void;
}

/**
 * The photo-search results surface: a preview while uploading, then the same
 * uniform grid + `ProductCard` as text search under a "Similar to your photo"
 * header with a thumbnail and Clear. Handles the no-results, error and
 * permission-denied states; results/errors are announced via a polite live
 * region.
 */
export function ImageSearchResults({
  status,
  errorKind,
  results,
  previewUri,
  noticeVisible,
  onCancel,
  onClear,
  onRetry,
  onSearchText,
  onDismissNotice,
}: ImageSearchResultsProps) {
  const columns = useColumnCount();
  const session = useSessionStatus();
  const userId = getUserId();
  const pathname = usePathname();
  const like = useLikeProduct(userId);
  const savingId = like.isPending ? like.variables : null;

  const isWorking = status === 'preparing' || status === 'uploading';

  const onHeartPress = (product: ImageSearchProduct) => {
    const action = resolveHeartAction(session);
    if (action === 'wait') return;
    if (action === 'login') {
      router.push(requireAuth('/discover' as Href, false, pathname));
      return;
    }
    like.mutate(product.id);
  };

  const header = (
    <View className="flex-row items-center gap-8">
      {previewUri ? (
        <Image
          source={previewUri}
          alt="Your search photo"
          className="h-56 w-56 rounded-md"
        />
      ) : null}
      <View className="flex-1 gap-4">
        <Text
          variant="headline"
          color="fg"
          accessibilityRole="header"
          numberOfLines={1}
        >
          Similar to your photo
        </Text>
        {status === 'success' ? (
          <Text
            variant="footnote"
            color="fg-muted"
            accessibilityLiveRegion="polite"
          >
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </Text>
        ) : null}
      </View>
      <Button variant="text" size="sm" onPress={onClear}>
        Clear
      </Button>
    </View>
  );

  if (isWorking) {
    return (
      <View className="gap-16 px-16 pt-16">
        {header}
        {noticeVisible ? (
          <InlineBanner
            status="info"
            label="Your photo is sent to Kikae to find similar products."
            actionLabel="Got it"
            onActionPress={onDismissNotice}
          />
        ) : null}
        <View className="flex-row items-center gap-8">
          <Text variant="callout" color="fg-muted" accessibilityLiveRegion="polite">
            Searching your photo…
          </Text>
          <Button variant="text" size="sm" onPress={onCancel}>
            Cancel
          </Button>
        </View>
        <SkeletonGrid columns={columns} />
      </View>
    );
  }
  if (status === 'error') {
    return (
      <View className="gap-16 px-16 pt-16">
        {header}
        {errorKind === 'permission-denied' ? (
          <View className="items-center gap-12 px-16 py-32">
            <Text variant="headline" color="fg" className="text-center">
              Camera or photo access is off
            </Text>
            <Text
              variant="callout"
              color="fg-muted"
              className="text-center"
              accessibilityLiveRegion="polite"
            >
              Enable access in Settings to search by photo.
            </Text>
            <Button variant="primary" onPress={() => void Linking.openSettings()}>
              Open Settings
            </Button>
          </View>
        ) : (
          <View className="items-center gap-12 px-16 py-32">
            <Text variant="headline" color="fg" className="text-center">
              {"Couldn't search that photo"}
            </Text>
            <Text
              variant="callout"
              color="fg-muted"
              className="text-center"
              accessibilityLiveRegion="polite"
            >
              {errorKind === 'too-large'
                ? 'That photo is larger than 15 MB. Pick a smaller one.'
                : errorKind === 'unsupported-type'
                  ? "That file isn't an image. Pick a photo."
                  : "We couldn't search it. Try again."}
            </Text>
            {errorKind === 'network' || errorKind === 'server' ? (
              <Button variant="primary" onPress={onRetry}>
                Retry
              </Button>
            ) : null}
          </View>
        )}
      </View>
    );
  }

  if (status === 'no-results') {
    return (
      <View className="gap-16 px-16 pt-16">
        {header}
        <View className="items-center gap-12 px-16 py-32">
          <Text variant="headline" color="fg" className="text-center">
            No similar products found
          </Text>
          <Text
            variant="callout"
            color="fg-muted"
            className="text-center"
            accessibilityLiveRegion="polite"
          >
            {"We couldn't find anything matching your photo."}
          </Text>
          <Button variant="primary" onPress={onRetry}>
            Try again
          </Button>
          <Button variant="text" onPress={onSearchText}>
            Search by text instead
          </Button>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      key={`image-search-${columns}`}
      data={results}
      numColumns={columns}
      keyExtractor={(item) => String(item.id)}
      columnWrapperStyle={columns > 1 ? { gap: 16 } : undefined}
      contentContainerStyle={{ padding: 16, gap: 16 }}
      ListHeaderComponent={<View className="gap-16 pb-16">{header}</View>}
      renderItem={({ item }) => (
        <ProductCard
          product={toImageCardProduct(item)}
          liked={false}
          saving={savingId === item.id}
          onLikePress={() => onHeartPress(item)}
        />
      )}
    />
  );
}

function SkeletonGrid({ columns }: { columns: number }) {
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
