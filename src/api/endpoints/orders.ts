import { z } from 'zod';

import { requestData } from '../client';
import { dateTime, id, money, nullableMoney, units } from '../helpers';
import { getUserId } from '../identity';

/**
 * `POST /getUserOrders` — `{user_id}` (list) or `{id}` (single).
 *
 * The backend returns the raw Eloquent `Order` model with its eager-loaded
 * relations (`$with=['product','transaction','color','logistic','address',
 * 'sizes']`) — NOT a DTO. This schema maps that raw shape into the flat
 * `item` / `delivery` / `transaction` shape the screens render, and strips the
 * private keys (store owner, transaction ids, etc.) along the way.
 */

const nullableString = z.string().nullable().optional();

const RawMediaSchema = z.object({ url: z.string().nullable() });

const RawProductSchema = z.object({
  name: z.string(),
  media: z.array(RawMediaSchema).nullish().transform((value) => value ?? []),
});

const RawSizeSchema = z.object({ size: z.string() });
const RawColorSchema = z.object({ name: z.string() });
const RawLogisticSchema = z.object({
  name: z.string().nullish(),
  logistic_name: z.string().nullish(),
  area: z.string().nullish(),
});

/**
 * Coerces a nullable relation the backend serializes inconsistently: an empty
 * array when absent and a single object (Eloquent `belongsTo` model) when
 * present. Normalizes both to an array for the flat screen shape.
 */
function relation<T extends z.ZodTypeAny>(item: T): z.ZodType<z.infer<T>[]> {
  return z
    .union([item, z.array(item)])
    .nullish()
    .transform((value) => {
      if (value == null) return [];
      return Array.isArray(value) ? value : [value];
    });
}

const RawTransactionSchema = z.object({
  tx_ref: z.string(),
  order_total: nullableMoney,
  logistic_fee: nullableMoney,
  amount_paid: nullableMoney,
});

const RawOrderSchema = z.object({
  id,
  status: z.string(),
  created_at: dateTime,
  name: z.string().nullish(),
  units,
  price: money,
  product: RawProductSchema.nullish(),
  sizes: relation(RawSizeSchema),
  color: relation(RawColorSchema),
  logistic: relation(RawLogisticSchema),
  city: nullableString,
  state: nullableString,
  delivery_address: nullableString,
  transportation_fee: nullableMoney,
  transaction: RawTransactionSchema.nullish(),
});

/** Internal order shape rendered by the screens (flattened from the raw DTO). */
export interface Order {
  id: string | number;
  status: string;
  created_at: string;
  item: {
    name: string;
    units: number;
    unit_price: number;
    subtotal: number;
    size: string | null;
    color: string | null;
    media_url: string | null;
  };
  delivery: {
    logistic_name: string | null;
    area: string | null;
    city: string | null;
    state: string | null;
    address: string | null;
    transportation_fee: number;
  };
  transaction: {
    tx_ref: string;
    order_total: number;
    logistic_fee: number;
    amount_paid: number;
  };
}

export const OrderSchema = RawOrderSchema.transform((raw): Order => ({
  id: raw.id,
  status: raw.status,
  created_at: raw.created_at,
  item: {
    name: raw.product?.name ?? raw.name ?? '',
    units: raw.units,
    unit_price: raw.price,
    subtotal: raw.price * raw.units,
    size: raw.sizes[0]?.size ?? null,
    color: raw.color[0]?.name ?? null,
    media_url: raw.product?.media[0]?.url ?? null,
  },
  delivery: {
    logistic_name:
      raw.logistic[0]?.name ?? raw.logistic[0]?.logistic_name ?? null,
    area: raw.logistic[0]?.area ?? null,
    city: raw.city ?? null,
    state: raw.state ?? null,
    address: raw.delivery_address ?? null,
    transportation_fee: raw.transportation_fee ?? 0,
  },
  transaction: {
    tx_ref: raw.transaction?.tx_ref ?? '',
    order_total: raw.transaction?.order_total ?? 0,
    logistic_fee: raw.transaction?.logistic_fee ?? 0,
    amount_paid: raw.transaction?.amount_paid ?? 0,
  },
}));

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
