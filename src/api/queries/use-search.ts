import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchSearch, type SearchParams } from '@/api/endpoints/search';
import { queryKeys } from '@/api/query-keys';

/** Search fires only once the text is at least 2 characters. */
export const MIN_QUERY_LENGTH = 2;

/**
 * Text search and category-browse results share one query. The key includes
 * the params, `keepPreviousData` keeps the old results visible while a new
 * query loads, and the query is `enabled` only when the input is valid (q is
 * 2+ chars, or a category is selected).
 */
export function useSearch(params: SearchParams) {
  const q = params.q?.trim() ?? '';
  const normalized: SearchParams = {
    q: q || undefined,
    category: params.category ?? undefined,
    sub: params.sub ?? undefined,
    type: params.type ?? undefined,
  };

  const enabled =
    q.length > 0 ? q.length >= MIN_QUERY_LENGTH : Boolean(params.category);

  return useQuery({
    queryKey: queryKeys.search(normalized),
    queryFn: ({ signal }) => fetchSearch(normalized, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}
