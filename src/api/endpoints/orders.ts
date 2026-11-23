import { z } from 'zod';

import { requestData } from '../client';
import { dateTime, id, money } from '../helpers';
import { getUserId } from '../identity';

/**
 * `POST /getUserOrders` — `{user_id}` (list) or `{id}` (single). Declares only
 * the fields the screens render; Zod strips the private store-owner/user data
 * the backend may still embed (`shop.vendor_fee`, `transaction.transaction_id`,
 * `item.product_id`, `item.category/subcategory/type`, `settled`, `updated_at`)
 * so none of it reaches state, logs or tests.
 */

const nullableString = z.string().nullable().optional();

const OrderItemSchema = z.object({
  name: z.string(),
  units: z.coerce.number().int().nonnegative(),
  unit_price: money,
  subtotal: money,
  size: nullableString,
  color: nullableString,
  media_url: nullableString,
});

const DeliverySchema = z.object({
  logistic_name: nullableString,
  area: nullableString,
  city: nullableString,
  state: nullableString,
  address: nullableString,
  transportation_fee: money,
});

const OrderTransactionSchema = z.object({
  tx_ref: z.string(),
  order_total: money,
  logistic_fee: money,
  amount_paid: money,
});

export const OrderSchema = z.object({
  id,
  status: z.string(),
  created_at: dateTime,
  item: OrderItemSchema,
  delivery: DeliverySchema,
  transaction: OrderTransactionSchema,
});

export type Order = z.infer<typeof OrderSchema>;

/** `POST /getUserOrders {user_id}` → the customer's orders (array). */
export function fetchOrders(signal?: AbortSignal): Promise<Order[]> {
  return requestData({
    base: 'api',
    path: '/getUserOrders',
    method: 'POST',
    body: { user_id: getUserId() },
    signal,
    dataSchema: z
      .array(OrderSchema)
      .nullish()
      .transform((value) => value ?? []),
  });
}

/** `POST /getUserOrders {id}` → a single order, or null when not found. */
export function fetchOrder(
  orderId: string | number,
  signal?: AbortSignal,
): Promise<Order | null> {
  return requestData({
    base: 'api',
    path: '/getUserOrders',
    method: 'POST',
    body: { id: orderId },
    signal,
    dataSchema: OrderSchema.nullable(),
  });
}

/**
 * `POST /updateOrder {id, status:"settled"}` (auth) — customer confirms a
 * makeup service is complete (`service_pending` → `settled`).
 */
export function settleOrder(orderId: string | number): Promise<unknown> {
  return requestData({
    base: 'api',
    path: '/updateOrder',
    method: 'POST',
    auth: true,
    body: { id: orderId, status: 'settled' },
    dataSchema: z.unknown(),
  });
}

/**
 * `POST /returns {order_id, reason, refund_method:"wallet"}` (auth) — customer
 * returns a delivered item. Response shape is UNVERIFIED; transport errors still
 * throw, but the parsed body is ignored.
 */
export function returnOrder(
  orderId: string | number,
  reason: string,
): Promise<unknown> {
  return requestData({
    base: 'api',
    path: '/returns',
    method: 'POST',
    auth: true,
    body: { order_id: orderId, reason, refund_method: 'wallet' },
    dataSchema: z.unknown(),
  });
}
