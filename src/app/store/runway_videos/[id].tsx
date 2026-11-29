import { Redirect, useLocalSearchParams } from 'expo-router';

import { parseStoreId, parseVideoId } from '@/features/runway/selectors';

/**
 * Legacy deep link `/store/runway_videos/[storeId]?video=<v>` redirects to the
 * new `/runway?v=<v>&store=<storeId>`. Both ids are validated; invalid values
 * fall back to `/runway`.
 */
export default function LegacyRunwayRedirect() {
  const { id, video } = useLocalSearchParams<{ id?: string; video?: string }>();
  const storeId = parseStoreId(id);
  const videoId = parseVideoId(video);

  if (storeId && videoId) {
    return <Redirect href={`/runway?v=${videoId}&store=${storeId}`} />;
  }
  return <Redirect href="/runway" />;
}
