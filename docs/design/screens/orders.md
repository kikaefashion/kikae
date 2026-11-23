# Orders (customer)

Customer order list + detail, with two ported actions. Built from the captured
`/getUserOrders` response (2026-11-23) — that DTO is the contract, not the legacy Eloquent
shape documented in `backend-findings.md`.

## Routes (outside the tabs)

- `/orders` → `OrdersScreen` — title "Orders | Kikae".
- `/orders/[id]` → `OrderDetailScreen` — title "Order #<id> | Kikae".
- TopBar stays; tab bar/sidebar hidden; `ScreenHeader` heads each page. Guests →
  `requireAuth` with `redirectTo`.

## Status model (one enum map)

- `src/utils/order-status.ts` owns the ONE map: `normalizeOrderStatus` (trim → lower → `_`)
  plus `ORDER_STATUS_META` (label + icon) and two flows. Never compare strings elsewhere.
- Standard flow: `order_placed → ready_for_delivery → dispatched → delivered → settled`.
- Makeup flow: `service_booked → service_pending → settled`.
- Unknown/missing → neutral "In progress" (never raw backend text). Icon + label — never
  color alone. `OrderStatusStepper` renders from this map only.

## Schema (declares only the fields used)

`Order { id, status, created_at, item, delivery, transaction }`

- `item { name, units, unit_price, subtotal, size?, color?, media_url? }`
- `delivery { logistic_name?, area?, city?, state?, address?, transportation_fee }`
- `transaction { tx_ref, order_total, logistic_fee, amount_paid }`
- Money via the `money` helper (number|string → number); totals shown via `formatNaira`,
  never recomputed. Dropped (private/unused): `shop.vendor_fee`,
  `transaction.transaction_id`, `item.product_id`/category/subcategory/type, `settled`,
  `updated_at`.

## Old screens → launch vs fast-follow

- **Launch (parity):** list rows (order #, local short date, status chip, image + name,
  server total); detail (stepper, item, delivery address, totals); settle + return actions.
- **Fast-follow (backlog.md):** multi-item grouping/"N more", "Visit product" link, "Write a
  review" (F4), copy tx_ref, makeup booking framing.

## Customer actions (ported)

- **Settle** (makeup, `service_pending`): `POST /updateOrder { id, status: "settled" }` (auth).
- **Return** (standard, `delivered`): `POST /returns { order_id, reason, refund_method: "wallet" }`
  (auth). Both behind a confirm `Dialog`; on success invalidate `['orders']` + `['orders', id]`.
- Backend authorization for these is UNVERIFIED beyond `auth:sanctum` route middleware — recorded
  in `backlog.md`.

## Entry points

- Profile tab: "My orders" link. Empty cart: secondary "My orders" link.
- Custom orders (F13) NOT built — reserve a hidden entry behind `customOrdersEnabled: false`.

## Freshness

- `['orders']` `staleTime` 30s; invalidate on the payment WebView close. No focus refetch.

## States

Skeleton (row list) → empty ("No orders yet" + Home link) → error (Retry) → offline (cached
list + banner). List: newest-first (client sort), virtualized `FlatList`, memoized rows,
expo-image thumbnails, client-side slicing + "Load more", pull-to-refresh. Detail: not-found
when the order is missing.
