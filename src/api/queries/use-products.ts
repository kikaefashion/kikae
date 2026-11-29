import { useQuery } from '@tanstack/react-query';

import { fetchProducts } from '@/api/endpoints/products';
import { queryKeys } from '@/api/query-keys';

/** The products list changes rarely — keep it fresh for a few minutes. */
const PRODUCTS_STALE_TIME = 1000 * 60 * 5;

/**
 * The shared products list (the Makeup tab's data source). A single query so
 * the tab reuses the same cache and never issues a duplicate request.
 */
export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: ({ signal }) => fetchProducts(signal),
    staleTime: PRODUCTS_STALE_TIME,
  });
}
