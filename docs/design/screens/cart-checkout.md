# Screen spec — Cart & checkout (`/cart`, `/checkout`, `/payment`)

## Purpose & primary action

Buy what's in the cart. **Primary action:** `/cart` change quantity / remove; `/checkout` pick an
address + delivery and pay; `/payment?reference=...` shows status and drives verify + recovery.
Money is the highest-scrutiny path: totals are server-computed and success is a server `verify`,
never a URL.

## Page template

Single column on phone; at `lg` (≥1024) two columns with a **sticky order summary** on the right
(items, subtotal, delivery, discount, total, Pay) and the flow on the left. All three routes sit
outside the tabs (tab bar / sidebar hidden, TopBar stays); a `ScreenHeader` heads each page. The
subtotal is labelled **"Estimated"**. Document titles: `Cart | Kikae`, `Checkout | Kikae`, and a
status-driven `Verifying | Kikae` / `Payment failed | Kikae` on the payment route.

## Server truth — the client never sends totals as authority

The client sends only choices (ids, units, area, coupon, address); the server re-computes totals,
delivery fees and discounts. The client never sends a total it computed, and never treats a URL or
`authorization_url` as proof of payment.

### Checkout intents (Slice B)

`/checkout` runs in **cart mode** (default: every non-excluded cart line, ids only) or **buy-now**
mode (`/checkout?mode=buyNow&product=<id>&size=<size_id>&color=<color_id>&units=1`). Slice B validates
the intent (numeric ids, `units=1`, `mode=buyNow` only) but never sends payment requests.

### Cart

- `POST {api}/addToCart` (auth) — `{units, product_id, size_id, color_id}` (normal item: measurement
  fields omitted, `isCustom` not sent).
- `POST {api}/getCart` — `{user_id}` → `data[]`, each line embedding `product` (`id, name, price,
old_price, units, status, isMakeup, thrift, media[{url}], sizes[{id,size}], colours[{id,name}]`)
  plus `id, units, size_id, color_id, isCustom, available_id`.
- `POST {api}/updateCart` — `{units, user_id, id, product_id}`; `POST {api}/removeFromCart` — `{id}`;
  `POST {api}/deleteCart` — `{user_id}`.

### Address (already on `/currentUser`)

Addresses arrive with the signed-in user (`GET/POST /currentUser` → `addresses`) — no fan-out, zero
extra requests. Add / edit: `POST {api}/addUserAddress` / `/updateUserAddress`
`{user_id, address, state_id, fname, lname, phone, city, info, isDefault}`; delete:
`POST {api}/deleteUserAddress` `{id}`. The form loads `GET {api}/getStates` → `data[{id, name}]`;
there is no LGA field; `info` is the optional landmark. Addresses and phone numbers are personal
data — never in URLs, logs, `localStorage` or analytics; they live only in the in-memory query cache.

### Delivery areas and fees

Chained **state → area → logistic**. `GET {api}/uniqueLogisticState` → `{message, states:[{id,name}]}`;
`POST {api}/uniqueLogisticStateArea` `{state_id}` → `{message, areas:[string]}`;
`POST {api}/stateAreaLogistic` `{state_id, area}` → `{message, logistics:[{…, area_id, area, cost,
extra_pickup_increment}]}`. **`area_id` comes from that `logistics[].area_id` field** (a
`logistic_destinations.id`), never free text; a state missing from `uniqueLogisticState` has no
delivery. Fees (server-computed): base = `cost`; extra pickup = `(vendor_locations − 1) ×
extra_pickup_increment`; extra weight = `floor(weight_kg − 20) × extra_weight_fee_per_kg` (0 if ≤ 20).

### Payment initiate & preflight

`POST {api}/payments/initiate` (auth) → Paystack `authorization_url` + `reference`. Preflight
`POST {api}/getPayment` (auth) takes **only** `{products:[{product_id, units, area_id}], coupon_code}`
— `products[].area_id` is required, and it needs **no** delivery address, state or city. It returns
server-computed totals only (`product_total, total_weight_in_kg, logistic_base_fee, extra_pickup_fee,
extra_weight_fee, logistic_charge, initial_total, discount, final_total, coupon_message, summary`);
the client never computes a total, and Pay stays disabled in Slice B. `/storeTransaction` does not
exist — never call it; orders are created inside verify.

## Payment flow & recovery

`initiate → open Paystack (test mode only) → return → verify/{reference}`. The payment route is
`/payment?reference=...`: Paystack appends the reference to the callback URL, so `callback_url` is the
bare `/payment` page. Persist the `reference` **before** opening Paystack: a short list on native via
`expo-secure-store`, on web in `localStorage` — references **only** (never tokens or amounts). Verify
each pending reference at most once per launch; drop on a terminal result or after 24 hours. The
idempotent `GET {api}/payments/verify/{reference}` verifies Paystack + amount, creates orders,
decrements stock, credits the vendor; the callback only **triggers** verify, never proves success.

Native opens Paystack in `react-native-webview` (Slice C); closing it is `cancelled` plus one verify;
web redirects the full page.

**States:** `initiating` · `pending` · `verifying` ("Do not close this page") · `success` (clear
reference; Home link) · `failed` (Retry = re-verify) · `cancelled` · `timeout` · `unknown` (app
killed — next launch re-verifies). Verify is idempotent; free products are not zero-total orders.

## Cart items

Quantity clamps to stock; `status !== "approved"` or `units === 0` renders unavailable/out-of-stock
and is excluded from checkout ids; remove (confirm); empty cart shows `EmptyState` with a Home link;
guests get `requireAuth`; offline keeps the cached list with a banner.

**Duplicates:** re-adding the same product/size/colour (`isCustom === "0"`) merges into the existing
line (`existing + new`, clamped to stock through `updateCart`), counting the SUM of units across all
lines of that product.

**Old-app items** (`isCustom` truthy `"1"` or `product.isMakeup` truthy) show "Not available in this
version" and are excluded; a `price === 0` line shows "Free item: claim it from its page" linking to
`/product/[id]`, excluded from checkout.

## Makeup & freebies (never in the cart)

Makeup (`product.isMakeup` truthy — **not** the category name; physical beauty products like
lipstick have `isMakeup` 0 and are normal) is never added to the cart; `addToCart` refuses it too.
Product detail shows no Add-to-cart bar; coverage/availability read-only. A freebie (`price === 0`) is never added: "Get for free" →
`/checkout?mode=buyNow&product=<id>&size=<size_id>&color=<color_id>&units=1` (ids only, never prices
or totals). Quantity fixed at 1; size/colour required when options exist; guests use `requireAuth`
with `redirectTo`. Slice B validates the buy-now intent; Slice C sends `products[]` to
`/payments/initiate` (initiate accepts both `products[]` and `cart_ids[]` — verified in the controller).

## Capability flags & Top bar

`cartEnabled` (false → flipped on by the Add-to-cart slice) hides Add to cart and gates `/cart`;
`customSizeEnabled` (false) hides custom-size entry; makeup booking stays off. Data cost: one cart
read, one preflight, three logistics calls, one initiate, one verify — no per-item fetches. The
TopBar cart badge is the sum of units of available lines from `['cart']` when signed in and
`cartEnabled`, hidden at 0.

## States & accessibility

Loading skeletons; empty cart; error + Retry; offline (cached cart/banner); not-approved / out-of-stock
item; price-changed note; no addresses → prompt; payment `initiating/pending/verifying/success/failed/
cancelled/timeout/unknown`; invalid coupon. One `h1` per screen; steppers/remove and pickers labelled;
payment status via `accessibilityLiveRegion`; ≥44px targets; two-tone focus; 200% text; color never
the only cue.

## Test cases (weighted toward payment safety)

1. Cart populated: one `/getCart`, zero per-item fetches; duplicate add merges and clamps across lines.
2. Excluded lines labelled, never in checkout ids; makeup/freebies never enter the cart.
3. Quantity clamps at stock; update/remove in-flight; empty cart; guest → login.
4. Address from `/currentUser` (default preselected); states list; forgiving phone; add/edit/delete.
5. Intent validation (bad ids, non-free buy-now, makeup, empty cart); guest redirect keeps the query.
6. Initiate returns one `authorization_url` + `reference`; Pay disabled in-flight; verify + recovery;
   never infer success from a URL; `/storeTransaction` never called; totals never sent client-side.

## Slices

- **A — Cart (read, change quantity, remove) + Add to cart on product detail:** `cartEnabled` flips on.
- **B — Checkout intent & address:** validates the intent, address picker + add/edit/delete (states
  list, no LGA); stops at a **disabled Pay button** — no payment requests.
- **C1 — Payment initiate, open Paystack, verify:** persist reference, idempotent verify, state machine.
- **C2 — Recovery:** launch-time re-verification of pending references.
- **D — Coupons & extras:** redeem/pick coupon, `coupon_message`, order-confirmation extras.

**Release gate:** the public release must not ship before Slice C (C1 + C2) is done.

## Questions (answered)

- Zero-amount (free) orders settled by a staging experiment; web reference storage is `localStorage` reference list only. Unauthenticated verify, picker folding, stock-between-preflight-and-verify are logged in `backlog.md`.
