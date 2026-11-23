import { useMutation, useQueryClient } from '@tanstack/react-query';

import { returnOrder, settleOrder } from '@/api/endpoints/orders';
import { queryKeys } from '@/api/query-keys';
import { useToast } from '@/components/ui/toast';

/**
 * The two ported customer actions. Each fires one request from its mutation;
 * on success both the list and the single-order caches are invalidated.
 */
export function useOrderActions(orderId: string | number) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    void queryClient.invalidateQueries({ queryKey: queryKeys.order(orderId) });
  };

  const settle = useMutation({
    mutationFn: () => settleOrder(orderId),
    onSuccess: () => {
      invalidate();
      toast.success('Service marked as complete');
    },
    onError: () => toast.error("Couldn't complete the service. Try again."),
  });

  const returnItem = useMutation({
    mutationFn: (reason: string) => returnOrder(orderId, reason),
    onSuccess: () => {
      invalidate();
      toast.success('Return requested');
    },
    onError: () => toast.error("Couldn't request the return. Try again."),
  });

  return { settle, returnItem };
}
