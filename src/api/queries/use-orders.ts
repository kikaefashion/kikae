import { useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchOrder, fetchOrders, type Order } from '@/api/endpoints/orders';
import { queryKeys } from '@/api/query-keys';
import { useSessionStatus, useUserId } from '@/session/session-store';

/** Orders appear right after the backend creates them post-payment. */
const ORDERS_STALE_TIME = 30_000; // 30s

/** Signed-in customer order list (`['orders']`); disabled for guests/unresolved id. */
export function useOrders() {
  const signedIn = useSessionStatus() === 'signedIn';
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: ({ signal }) => fetchOrders(signal),
    enabled: signedIn && userId !== null,
    staleTime: ORDERS_STALE_TIME,
  });
}

/**
 * Single order (`['orders', id]`). Seeds from the list cache when the order is
 * already there (no detail request); otherwise fetches `{id}` on open.
 */
export function useOrder(orderId: string | number) {
  const queryClient = useQueryClient();
  const signedIn = useSessionStatus() === 'signedIn';
  return useQuery({
    queryKey: queryKeys.order(orderId),
    queryFn: ({ signal }) => fetchOrder(orderId, signal),
    enabled: signedIn,
    staleTime: ORDERS_STALE_TIME,
    initialData: () => {
      const list = queryClient.getQueryData<Order[]>(queryKeys.orders);
      return list?.find((order) => String(order.id) === String(orderId));
    },
  });
}
