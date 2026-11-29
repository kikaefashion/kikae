import { z } from 'zod';

import { requestData } from '../client';

/**
 * `POST /getPayment` (auth) preflight. The body is exactly
 * `{products:[{product_id, units, area_id}], coupon_code}` — `products[].area_id`
 * is required and there is no delivery address, state or city in the request.
 * The response is a flat server-computed totals object (no `data` envelope).
 */

const fee = z
  .union([z.number(), z.string()])
  .transform((value) => Number(value))
  .refine((value) => Number.isFinite(value));

export const PaymentQuoteSchema = z.object({
  product_total: fee,
  total_weight_in_kg: fee,
  logistic_base_fee: fee,
  extra_pickup_fee: fee,
  extra_weight_fee: fee,
  logistic_charge: fee,
  initial_total: fee,
  discount: fee,
  final_total: fee,
  coupon_message: z.string(),
  summary: z.object({
    unique_vendor_locations: fee,
    extra_pickup_increment_per_vendor: fee,
    extra_weight_fee_per_kg: fee,
    extra_kg_charged: fee,
  }),
});
export type PaymentQuote = z.infer<typeof PaymentQuoteSchema>;

export interface PaymentProductInput {
  product_id: string | number;
  units: number;
  area_id: string | number;
}

export function fetchPaymentQuote(
  input: { products: PaymentProductInput[]; couponCode?: string },
  signal?: AbortSignal,
): Promise<PaymentQuote> {
  return requestData({
    base: 'api',
    path: '/getPayment',
    method: 'POST',
    auth: true,
    body: {
      products: input.products,
      coupon_code: input.couponCode ?? '',
    },
    signal,
    dataSchema: PaymentQuoteSchema,
  });
}
