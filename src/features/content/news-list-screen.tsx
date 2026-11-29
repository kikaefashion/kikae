import { useRouter, type Href } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';

import type { NewsListItem } from '@/api/endpoints/news';
import { useNewsList } from '@/api/queries/use-news';
import { DocumentTitle } from '@/components/document-title';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Image } from '@/components/ui/image';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';
import { mediaUrl } from '@/utils/media-url';
import { relativeTime } from '@/utils/date';

import { deriveExcerpt, publishedNews } from './content';

function NewsCard({
  item,
  onPress,
}: {
  item: NewsListItem;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={item.title}
      onPress={onPress}
      className="overflow-hidden rounded-lg border border-line bg-surface"
    >
      <Image
        source={mediaUrl(item.image)}
        alt={item.title}
        className="w-full"
        style={{ aspectRatio: 16 / 9 }}
      />
      <View className="gap-8 p-16">
        <Text variant="title-3" color="fg" numberOfLines={3}>
          {item.title}
        </Text>
        <Text variant="callout" color="fg-muted" numberOfLines={2}>
          {deriveExcerpt(item.excerpt, '')}
        </Text>
        <View className="flex-row items-center gap-8">
          {item.author ? (
            <Text variant="footnote" color="fg-muted" numberOfLines={1}>
              {item.author}
            </Text>
          ) : null}
          {item.author && item.published_at ? (
            <Text variant="footnote" color="fg-muted" aria-hidden>
              {'\u2022'}
            </Text>
          ) : null}
          {item.published_at ? (
            <Text variant="footnote" color="fg-muted">
              {relativeTime(item.published_at)}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function NewsListSkeleton() {
  return (
    <View className="gap-16">
      {Array.from({ length: 3 }).map((_, index) => (
        <View
          key={index}
          className="overflow-hidden rounded-lg border border-line bg-surface"
        >
          <View style={{ aspectRatio: 16 / 9 }} className="w-full bg-skeleton" />
          <View className="gap-8 p-16">
            <Skeleton shape="text" lines={2} />
            <Skeleton shape="text" lines={1} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function NewsListScreen() {
  const router = useRouter();
  const query = useNewsList();

  const pages = query.data?.pages ?? [];
  const seen = new Set<number>();
  const items = pages
    .flatMap((page) => page.data)
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  const articles = publishedNews(items);

  const isLoading = query.isLoading;
  const isError = query.isError && articles.length === 0;

  const openArticle = (id: number) =>
    router.push(`/news/${id}` as Href);

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.fashionNews} />
      <ScreenHeader title="Fashion news" backHref="/" />
      {isLoading ? (
        <View
          style={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16 }}
        >
          <NewsListSkeleton />
        </View>
      ) : isError ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : articles.length === 0 ? (
        <EmptyState title="No news yet" />
      ) : (
        <FlatList
          data={articles}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 32,
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
            gap: 16,
          }}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) {
              void query.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <View className="py-16">
                <Skeleton shape="text" lines={1} />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <NewsCard item={item} onPress={() => openArticle(item.id)} />
          )}
        />
      )}
    </View>
  );
}
