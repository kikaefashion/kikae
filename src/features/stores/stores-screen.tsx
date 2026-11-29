import { FlatList, View } from 'react-native';

import { useStores } from '@/api/queries/use-store';
import { DocumentTitle } from '@/components/document-title';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import {
  OfflineState,
  useConnectivity,
} from '@/components/ui/offline-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { StoreCircle } from '@/components/ui/store-circle';
import { PAGE_TITLES } from '@/config/titles';
import { useColumnCount } from '@/utils/layout';

/** Store directory (`/stores`): a responsive grid of circular store cards. */
export function StoresScreen() {
  const columns = useColumnCount();
  const stores = useStores();
  const { isConnected } = useConnectivity();
  const offline = isConnected === false;
  const data = stores.data ?? [];

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.stores} />
      <ScreenHeader title={PAGE_TITLES.stores} />
      {stores.isLoading ? (
        <StoresSkeleton columns={columns} />
      ) : offline ? (
        <OfflineState onRetry={() => void stores.refetch()} />
      ) : stores.isError ? (
        <ErrorState onRetry={() => void stores.refetch()} />
      ) : data.length === 0 ? (
        <EmptyState
          title="No stores yet"
          hint="Check back soon for vendors near you."
        />
      ) : (
        <FlatList
          key={`stores-${columns}`}
          data={data}
          numColumns={columns}
          keyExtractor={(store) => String(store.id)}
          columnWrapperStyle={columns > 1 ? { gap: 16 } : undefined}
          contentContainerStyle={{ padding: 16, gap: 16 }}
          renderItem={({ item }) => <StoreCircle store={item} />}
        />
      )}
    </View>
  );
}

function StoresSkeleton({ columns }: { columns: number }) {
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
