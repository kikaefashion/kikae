import { useQuery } from '@tanstack/react-query';

import { fetchLogistics } from '@/api/endpoints/delivery';
import { queryKeys } from '@/api/query-keys';

/** Long-cached logistics options for a chosen state + area. */
const STALE_TIME = 60 * 60 * 1000;

export function useLogistics(
  stateId: string | number | null,
  area: string | null,
) {
  return useQuery({
    queryKey: queryKeys.logistics(stateId ?? '', area ?? ''),
    queryFn: ({ signal }) =>
      fetchLogistics(stateId as string | number, area as string, signal),
    enabled: stateId !== null && area !== null,
    staleTime: STALE_TIME,
  });
}
