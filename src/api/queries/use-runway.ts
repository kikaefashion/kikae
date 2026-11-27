import { useQuery } from '@tanstack/react-query';

import { fetchRunway } from '@/api/endpoints/runway';
import { queryKeys } from '@/api/query-keys';

/** Runway videos change rarely — keep the list fresh for a few minutes. */
const RUNWAY_STALE_TIME = 1000 * 60 * 5; // 5 min

/**
 * The runway feed. `enabled` gates the request to when the tab is focused (the
 * screen passes `useIsFocused()`), and there is no refetch on focus/window.
 */
export function useRunway(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.runway,
    queryFn: ({ signal }) => fetchRunway(signal),
    staleTime: RUNWAY_STALE_TIME,
    enabled,
  });
}
