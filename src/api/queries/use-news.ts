import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';

import { fetchNewsArticle, fetchNewsList } from '@/api/endpoints/news';
import { queryKeys } from '@/api/query-keys';

const NEWS_STALE_TIME = 1000 * 60 * 5; // 5 min

/**
 * Fashion-news list, paged server-side (the endpoint paginates by `page`).
 * Each page is validated by `NewsListPageSchema` (which drops `content`), and
 * pages are accumulated client-side with de-duplication by id in the screen.
 */
export function useNewsList() {
  return useInfiniteQuery({
    queryKey: queryKeys.news,
    queryFn: ({ pageParam, signal }) => fetchNewsList(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.current_page < lastPage.last_page
        ? lastPage.current_page + 1
        : undefined,
    staleTime: NEWS_STALE_TIME,
    placeholderData: keepPreviousData,
  });
}

/** A single article (with `content`), fetched once on open. */
export function useNewsArticle(id: string | number | null) {
  return useQuery({
    queryKey: queryKeys.newsArticle(id ?? ''),
    queryFn: ({ signal }) => fetchNewsArticle(id as string | number, signal),
    staleTime: NEWS_STALE_TIME,
    enabled: id !== null,
  });
}
