import { useQuery } from '@tanstack/react-query';

import { fetchStates } from '@/api/endpoints/address';
import { queryKeys } from '@/api/query-keys';

/** Nigerian states list for the address form (`GET /getStates`). */
export function useStates() {
  return useQuery({
    queryKey: queryKeys.states,
    queryFn: ({ signal }) => fetchStates(signal),
  });
}
