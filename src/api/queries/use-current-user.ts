import { useQuery } from '@tanstack/react-query';

import { fetchCurrentUser } from '@/api/endpoints/current-user';
import { queryKeys } from '@/api/query-keys';

export interface UseCurrentUserOptions {
  /** Only fetch when true (e.g. skip the request for guests). */
  enabled?: boolean;
}

export function useCurrentUser(options?: UseCurrentUserOptions) {
  const enabled = options?.enabled ?? true;
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    enabled,
  });
}
