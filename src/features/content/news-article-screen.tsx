import type { Href } from 'expo-router';
import { View } from 'react-native';

import { useNewsArticle } from '@/api/queries/use-news';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Image } from '@/components/ui/image';
import { ReadingLayout } from '@/components/ui/reading-layout';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { PAGE_TITLES } from '@/config/titles';
import { mediaUrl } from '@/utils/media-url';
import { relativeTime } from '@/utils/date';

import { isPublishedArticle, splitParagraphs } from './content';
import { shareNews } from './share';

export function NewsArticleScreen({ id }: { id: number }) {
  const query = useNewsArticle(id);
  const toast = useToast();
  const article = query.data;

  const onShare = async () => {
    if (!article) return;
    const outcome = await shareNews(article);
    if (outcome === 'copied') toast.info('Link copied');
  };

  if (query.isLoading) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.fashionNews} />
        <ScreenHeader title="" backHref={'/news' as Href} />
        <ReadingLayout>
          <Skeleton shape="banner" />
          <Skeleton shape="text" lines={2} />
          <Skeleton shape="text" lines={5} />
        </ReadingLayout>
      </View>
    );
  }

  if (query.isError || !article || !isPublishedArticle(article)) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.fashionNews} />
        <ScreenHeader title="" backHref={'/news' as Href} />
        <EmptyState title="Article unavailable" />
      </View>
    );
  }

  const paragraphs = splitParagraphs(article.content);

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={article.title} />
      <ScreenHeader
        title=""
        backHref={'/news' as Href}
        right={
          <Button
            variant="secondary"
            size="md"
            icon="share-outline"
            onPress={() => void onShare()}
          >
            Share
          </Button>
        }
      />
      <ReadingLayout>
        <Image
          source={mediaUrl(article.image)}
          alt={article.title}
          className="w-full rounded-lg"
          style={{ aspectRatio: 16 / 9 }}
        />
        <Text variant="title-1" color="fg" accessibilityRole="header">
          {article.title}
        </Text>
        <View className="flex-row flex-wrap items-center gap-8">
          {article.author ? (
            <Text variant="footnote" color="fg-muted">
              By {article.author}
            </Text>
          ) : null}
          {article.author && article.published_at ? (
            <Text variant="footnote" color="fg-muted" aria-hidden>
              {'\u2022'}
            </Text>
          ) : null}
          {article.published_at ? (
            <Text variant="footnote" color="fg-muted">
              {relativeTime(article.published_at)}
            </Text>
          ) : null}
        </View>
        {paragraphs.length > 0
          ? paragraphs.map((paragraph, index) => (
              <Text key={index} variant="body" color="fg-secondary">
                {paragraph}
              </Text>
            ))
          : null}
      </ReadingLayout>
    </View>
  );
}
