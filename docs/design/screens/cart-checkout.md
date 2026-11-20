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

`GET {api}/uniqueLogisticState` → `POST {api}/uniqueLogisticStateArea` `{state_id}` →
`POST {api}/stateAreaLogistic` `{state_id, area}` (logistics). The fee is `logistic_destinations.cost`
keyed by an **`area_id`** — checkout sends `area_id` (never free text) to `/payments/initiate`.

### Payment initiate

`POST {api}/payments/initiate` (auth) — `{callback_url, cart_ids[] | products[] (product_id, units,
area_id), coupon_code, delivery_address, area_id, phone_number, city, state}` → Paystack
`authorization_url` + `reference`. Preflight `POST {api}/getPayment` `{products[], coupon_code}` →
`products_total, logistic_base_fee, extra_pickup_fee, extra_weight_fee, discount, final_total`.
`POST {api}/storeTransaction` does **not** exist — never call it; orders are created inside verify.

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
guests get `requireAuth`; offline keeps the cached list with a banner; a server `final_total`
differing from the listed price surfaces as a line note.

**Duplicates:** adding the same product, size and colour (with `isCustom === "0"`) updates the
existing line to `existing units + new units`, clamped to stock, through `updateCart`; the clamp
counts the SUM of units across all lines of that product. Pre-existing duplicate lines show as
returned.

**Old-app items** (detected by `isCustom` truthy `"1"` or `product.isMakeup` truthy — never the
measurement fields) show "Not available in this version" and are visibly excluded from checkout. A
line whose `product.price` is 0 shows "Free item: claim it from its page" with a link to
`/product/[id]`, excluded from checkout.

## Makeup & freebies (never in the cart)

Makeup (`product.isMakeup` truthy — **not** the category name; physical beauty products like
lipstick have `isMakeup` 0 and are normal) is never added to the cart; `addToCart` refuses it too.
Product detail shows no Add-to-cart bar; coverage + availability stay read-only with "Booking isn't
available in the app yet". A freebie (`price === 0`) is never added: its button is "Get for free" →
`/checkout?mode=buyNow&product=<id>&size=<size_id>&color=<color_id>&units=1` (ids only, never prices
or totals). Quantity fixed at 1; size/colour required when options exist; guests use `requireAuth`
with `redirectTo`. Slice B validates the buy-now intent; Slice C sends `products[]` to `/getPayment`
and `/payments/initiate` (**UNVERIFIED**: confirm initiate accepts `products[]` without a cart).

## Capability flags & Top bar

`cartEnabled` (false → flipped on by the Add-to-cart slice) hides Add to cart and gates `/cart`;
`customSizeEnabled` (false) hides custom-size entry; makeup booking stays off. Until `cartEnabled`
flips, `/cart`, `/checkout` and `/payment` render a `ComingSoon` shell. Data cost: one cart read, one
preflight, three logistics calls, one initiate, one verify — no per-item product fetches. The TopBar
cart badge is the sum of units of available lines from `['cart']` when signed in and `cartEnabled`,
hidden at 0.

## States & accessibility

Loading skeletons; empty cart; error + Retry; offline (cached cart/banner); not-approved /
out-of-stock item; price-changed note; no addresses → prompt; payment
`initiating/pending/verifying/success/failed/cancelled/timeout/unknown`; invalid coupon. One `h1` per
screen; steppers/remove labelled; pickers labelled selects; payment status via
`accessibilityLiveRegion` (web); ≥44px targets; two-tone focus; 200% text; color never the only cue.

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

- Zero-amount (free) orders settled by a staging experiment; web reference storage is `localStorage`
  reference list only. Unauthenticated verify, picker folding, stock-between-preflight-and-verify are logged in `backlog.md`.
