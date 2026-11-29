import { useQuery } from '@tanstack/react-query';

import {
  fetchStore,
  fetchStoreFollowers,
  fetchStoreLikes,
  fetchStoreProducts,
  fetchStores,
} from '@/api/endpoints/stores';
import { queryKeys } from '@/api/query-keys';

/** Stores change rarely — keep the directory fresh for a few minutes. */
const STORES_STALE_TIME = 1000 * 60 * 5;

export function useStores() {
  return useQuery({
    queryKey: queryKeys.stores,
    queryFn: ({ signal }) => fetchStores(signal),
    staleTime: STORES_STALE_TIME,
  });
}

export function useStore(id: string | number | null) {
  return useQuery({
    queryKey: queryKeys.store(id ?? ''),
    queryFn: ({ signal }) => fetchStore(id as string | number, signal),
    enabled: id !== null,
    staleTime: STORES_STALE_TIME,
  });
}

export function useStoreProducts(id: string | number | null) {
  return useQuery({
    queryKey: queryKeys.storeProducts(id ?? ''),
    queryFn: ({ signal }) => fetchStoreProducts(id as string | number, signal),
    enabled: id !== null,
    staleTime: STORES_STALE_TIME,
  });
}

export function useStoreFollowers(id: string | number | null) {
  return useQuery({
    queryKey: queryKeys.storeFollowers(id ?? ''),
    queryFn: ({ signal }) => fetchStoreFollowers(id as string | number, signal),
    enabled: id !== null,
  });
}

export function useStoreLikes(id: string | number | null) {
  return useQuery({
    queryKey: queryKeys.storeLikes(id ?? ''),
    queryFn: ({ signal }) => fetchStoreLikes(id as string | number, signal),
    enabled: id !== null,
  });
}
