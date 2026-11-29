import { useQuery } from '@tanstack/react-query';

import { fetchAreas } from '@/api/endpoints/delivery';
import { queryKeys } from '@/api/query-keys';

/** Long-cached areas for a chosen state. */
const STALE_TIME = 60 * 60 * 1000;

export function useAreas(stateId: string | number | null) {
  return useQuery({
    queryKey: queryKeys.areas(stateId ?? ''),
    queryFn: ({ signal }) => fetchAreas(stateId as string | number, signal),
    enabled: stateId !== null,
    staleTime: STALE_TIME,
  });
}
