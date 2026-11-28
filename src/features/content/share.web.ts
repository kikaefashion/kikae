import type { NewsArticle } from '@/api/endpoints/news';
import { env } from '@/config/env';
import { resolveAppUrl, type ShareOutcome } from '@/features/runway/share-link';

import { buildNewsLink } from './content';

/** Web share: `navigator.share` when available, else copies the link. */
export async function shareNews(article: NewsArticle): Promise<ShareOutcome> {
  const link = buildNewsLink(resolveAppUrl(env.appUrl), article.id);

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: article.title, url: link });
      return 'shared';
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'shared';
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(link);
  }
  return 'copied';
}
