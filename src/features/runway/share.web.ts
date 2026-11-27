import type { RunwayVideo } from '@/api/endpoints/runway';
import { env } from '@/config/env';

import { buildRunwayLink, resolveAppUrl, type ShareOutcome } from './share-link';

/** Web share: `navigator.share` when available, else copies the link. */
export async function shareRunway(video: RunwayVideo): Promise<ShareOutcome> {
  const link = buildRunwayLink(resolveAppUrl(env.appUrl), video.id);

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: video.title, url: link });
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
