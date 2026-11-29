import { useQuery } from '@tanstack/react-query';

import { fetchLogisticStates } from '@/api/endpoints/delivery';
import { queryKeys } from '@/api/query-keys';

/** Long-cached delivery states (24h). */
const STALE_TIME = 24 * 60 * 60 * 1000;

export function useLogisticStates() {
  return useQuery({
    queryKey: queryKeys.logisticStates,
    queryFn: ({ signal }) => fetchLogisticStates(signal),
    staleTime: STALE_TIME,
  });
}
