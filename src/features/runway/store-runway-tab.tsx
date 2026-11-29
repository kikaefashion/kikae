import { Link, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { StoreRunwayRow } from '@/api/endpoints/runway';
import { useStoreRunway } from '@/api/queries/use-runway';
import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { relativeTime } from '@/utils/date';

export interface StoreRunwayTabProps {
  storeId: string | number;
  /** The query is enabled only while this tab is active. */
  active: boolean;
}

/**
 * Storefront Runway tab: the store's videos as text rows (play icon, title,
 * description, likes/comments counts, relative date). No thumbnails exist
 * (backlog). Tapping a row opens `/runway?v=<id>&store=<storeId>`.
 */
export function StoreRunwayTab({ storeId, active }: StoreRunwayTabProps) {
  const query = useStoreRunway(storeId, active);

  if (query.isLoading) return <RunwayRowsSkeleton />;
  if (query.isError) return <ErrorState onRetry={() => void query.refetch()} />;

  const rows = query.data ?? [];
  if (rows.length === 0) {
    return (
      <EmptyState
        title="No runway videos yet"
        hint="This store hasn't posted any runway videos."
      />
    );
  }

  return (
    <View className="gap-8">
      {rows.map((item) => (
        <RunwayRow key={String(item.id)} row={item} storeId={storeId} />
      ))}
    </View>
  );
}

function RunwayRow({
  row,
  storeId,
}: {
  row: StoreRunwayRow;
  storeId: string | number;
}) {
  const href = `/runway?v=${row.id}&store=${storeId}` as Href;

  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Runway video: ${row.title}`}
        className={`flex-row items-center gap-16 rounded-md border border-line bg-surface p-16 ${focusRing}`}
        style={({ pressed }) => [
          { minHeight: TOUCH_TARGET },
          pressed ? { opacity: 0.7 } : null,
        ]}
      >
        <View className="h-40 w-40 items-center justify-center rounded-full bg-primary">
          <Icon name="play" size={20} color="on-primary" aria-hidden />
        </View>
        <View className="flex-1 gap-4">
          <Text variant="subhead" color="fg" numberOfLines={1}>
            {row.title}
          </Text>
          {row.description ? (
            <Text variant="caption" color="fg-muted" numberOfLines={2}>
              {row.description}
            </Text>
          ) : null}
          <View className="flex-row items-center gap-12">
            <Text variant="footnote" color="fg-muted">
              {relativeTime(row.created_at)}
            </Text>
            <Text variant="footnote" color="fg-muted">
              {row.likes_count} likes
            </Text>
            <Text variant="footnote" color="fg-muted">
              {row.comments_count} comments
            </Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

function RunwayRowsSkeleton() {
  return (
    <View className="gap-8 p-16">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-64 rounded-md" />
      ))}
    </View>
  );
}
