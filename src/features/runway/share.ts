import { Share } from 'react-native';

import type { RunwayVideo } from '@/api/endpoints/runway';
import { env } from '@/config/env';

import { buildRunwayLink, resolveAppUrl, type ShareOutcome } from './share-link';

/** Native share via the system Share sheet (title + link). */
export async function shareRunway(video: RunwayVideo): Promise<ShareOutcome> {
  const link = buildRunwayLink(resolveAppUrl(env.appUrl), video.id);
  await Share.share({
    title: video.title,
    message: `Check out this runway video: ${link}`,
    url: link,
  });
  return 'shared';
}
