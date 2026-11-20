import { useQuery } from '@tanstack/react-query';

import {
  fetchPaymentQuote,
  type PaymentProductInput,
} from '@/api/endpoints/payment-quote';
import { queryKeys } from '@/api/query-keys';

/**
 * Preflight query. The key is the full `products` array (each item embeds its
 * `area_id`), so a change to the items or the chosen delivery area produces a
 * new cache entry — an out-of-order response for an old key can never overwrite
 * a newer one. Disabled until a delivery area is chosen.
 */
export function usePaymentQuote(products: PaymentProductInput[] | null) {
  return useQuery({
    queryKey: queryKeys.paymentQuote(products ?? []),
    queryFn: ({ signal }) =>
      fetchPaymentQuote({ products: products as PaymentProductInput[] }, signal),
    enabled: products !== null && products.length > 0,
  });
}
