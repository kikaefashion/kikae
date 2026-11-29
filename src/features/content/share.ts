import { Share } from 'react-native';

import type { NewsArticle } from '@/api/endpoints/news';
import { env } from '@/config/env';
import { resolveAppUrl, type ShareOutcome } from '@/features/runway/share-link';

import { buildNewsLink } from './content';

/** Native share via the system Share sheet (title + link). */
export async function shareNews(article: NewsArticle): Promise<ShareOutcome> {
  const link = buildNewsLink(resolveAppUrl(env.appUrl), article.id);
  await Share.share({
    title: article.title,
    message: `Check out this article: ${link}`,
    url: link,
  });
  return 'shared';
}
