import { useLocalSearchParams, type Href } from 'expo-router';
import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { EmptyState } from '@/components/ui/empty-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { PAGE_TITLES } from '@/config/titles';
import { NewsArticleScreen } from '@/features/content/news-article-screen';

export default function NewsArticleRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.fashionNews} />
        <ScreenHeader title="" backHref={'/news' as Href} />
        <EmptyState title="Article unavailable" />
      </View>
    );
  }

  return <NewsArticleScreen id={numericId} />;
}
