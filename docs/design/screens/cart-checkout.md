# Screen spec — Cart & checkout (`/cart`, `/checkout`, `/payment`)

## Purpose & primary action

Buy what's in the cart. **Primary action:** `/cart` change quantity / remove; `/checkout` pick an
address + delivery and pay; `/payment?reference=...` shows status and drives verify + recovery. Money
is the highest-scrutiny path: totals are server-computed and success is a server `verify`, never a URL.

## Page template

Single column on phone; at `lg` (≥1024) two columns with a **sticky order summary** on the right and
the flow on the left. All three routes sit outside the tabs (tab bar / sidebar hidden, TopBar stays);
a `ScreenHeader` heads each page. The subtotal is labelled **"Estimated"**. Document titles: `Cart |
Kikae`, `Checkout | Kikae`, and a status-driven `Verifying | Kikae` / `Payment failed | Kikae` on the
payment route.

## Server truth — the client never sends totals as authority

The client sends only choices (ids, units, area, coupon, address); the server re-computes totals,
delivery fees and discounts. The client never sends a total it computed, and never treats a URL or
`authorization_url` as proof of payment.

### Checkout intents (Slice B)

`/checkout` runs in **cart mode** (default: every non-excluded cart line, ids only) or **buy-now**
mode (`/checkout?mode=buyNow&product=<id>&size=<size_id>&color=<color_id>&units=1`). Slice B validates
the intent (numeric ids, `units=1`, `mode=buyNow` only) but never sends payment requests.

### Cart

`POST {api}/addToCart` (auth) — `{units, product_id, size_id, color_id}` (measurement fields omitted,
`isCustom` not sent). `POST {api}/getCart` — `{user_id}` → `data[]`, each line embedding `product` (id,
name, price, old_price, units, status, isMakeup, thrift, media, sizes, colours) plus `id, units,
size_id, color_id, isCustom, available_id`. `POST {api}/updateCart` — `{units, user_id, id, product_id}`;
`POST {api}/removeFromCart` — `{id}`; `POST {api}/deleteCart` — `{user_id}`.

### Address (already on `/currentUser`)

Addresses arrive with the signed-in user (`GET/POST /currentUser` → `addresses`) — no fan-out. Add /
edit: `POST {api}/addUserAddress` / `/updateUserAddress` `{user_id, address, state_id, fname, lname,
phone, city, info, isDefault}`; delete: `POST {api}/deleteUserAddress` `{id}`. Form loads
`GET {api}/getStates` → `data[{id, name}]`; no LGA; `info` is the optional landmark. Addresses and
phone numbers are personal data — never in URLs, logs, `localStorage` or analytics.

### Delivery areas and fees

Chained **state → area → logistic**. `GET {api}/uniqueLogisticState` → `{message, states:[{id,name}]}`;
`POST {api}/uniqueLogisticStateArea` `{state_id}` → `{message, areas:[string]}`;
`POST {api}/stateAreaLogistic` `{state_id, area}` → `{message, logistics:[{…, area_id, area, cost,
extra_pickup_increment}]}`. **`area_id` is `logistics[].area_id`** (a `logistic_destinations.id`),
never free text. Fees (server-computed): base = `cost`; extra pickup = `(vendor_locations − 1) ×
extra_pickup_increment`; extra weight = `floor(weight_kg − 20) × extra_weight_fee_per_kg`.

### Payment initiate & preflight (UNVERIFIED-CODE)

`POST {api}/payments/initiate` (auth) → `{status:true, authorization_url, reference, payment_id,
amount_expected, callback_url}` (`PaymentController.php:441-449`); the client uses only
`authorization_url` + `reference`. Failures: 400 `{message}`, 500 `{status:false,message}`. Exact body —
ids + address only, **never a total** (old `initiatePayment.ts:36-50`): cart mode sends
`{callback_url, cart_ids, delivery_address, coupon_code, area_id, phone_number, city, state}` where
`cart_ids` = non-excluded line ids, `area_id` = logistic `area_id`, `city` = the delivery **area** name,
`state` = the delivery **state** name (`OrderConfirmation.tsx:114-125`); buyNow mode sends
`products:[{product_id, units:1, area_id}]` instead of `cart_ids`.

`callback_url` = `<origin>/payment` (the bare `/payment` page). Web: `window.location.origin +
'/payment'`; native: `Constants.expoConfig.extra.apiBaseUrl + '/payment'` (app.config.ts per-env
origin). The old app's `callback_url` was dead (typed, never serialized); the new app sends it.
Paystack's own redirect is hardcoded server-side to `verify_payment.php` (`PaymentController.php:52-56,
406`), then redirects to the stored `callback_url` — UNVERIFIED-CODE.

Preflight `POST {api}/getPayment` (auth) takes **only**
`{products:[{product_id, units, area_id}], coupon_code}` → server-computed totals; the client never
computes a total. `/storeTransaction` does not exist — orders are created inside verify.

## Payment flow & recovery

`initiate → open Paystack (test mode only) → return → verify/{reference}`. Persist `reference`
**before** opening Paystack (native SecureStore / web localStorage; references only, 24h expiry,
timestamped). Callback only **triggers** verify, never proves success. Verify `GET {api}/payments/verify/{reference}`:

- success — 200 `{success:true,message:"Payment verified successfully"}` (`:1253-1259`); marks the
  reference confirmed for this session (in-memory only).
- already-processed — 200 `{success:true,message:"Payment already processed"}` (`:476-481`): its **own
  state** (backend also sets `processed=1` on a failed payment), never success; neutral copy + reference,
  cart refreshed; success only if this session already confirmed that reference.
- failed — 200 `{success:false,message:"Payment failed"}` (`:512`, terminal); amount mismatch = 400
  (`:518`, terminal); unknown reference = 404 (`:461`) → not-found; server error = 500 (`:492,497,502,1264`,
  retryable); any other shape → "pending", never success.

States: `idle → initiating → pending` (Paystack open) `→ verifying → success | failed | cancelled |
already-processed | timeout`. Failed "Try again" → checkout for a **new initiate** (never re-verifies);
drops the reference. Cancel makes **no** verify request — keeps the reference + timestamp for C2, shows
"Payment cancelled. If you were charged, we'll check automatically." Callback interception still verifies.

## Cart items

Quantity clamps to stock; `status !== "approved"` or `units === 0` renders unavailable/out-of-stock
and is excluded from checkout ids; remove (confirm); empty cart shows `EmptyState` with a Home link;
guests get `requireAuth`; offline keeps the cached list with a banner.

**Duplicates:** re-adding the same product/size/colour (`isCustom === "0"`) merges into the existing
line (`existing + new`, clamped to stock via `updateCart`), counting the SUM of units across lines.

**Old-app items** (`isCustom` truthy `"1"` or `product.isMakeup` truthy) show "Not available in this
version" and are excluded; a `price === 0` line shows "Free item: claim it from its page" (link
`/product/[id]`), excluded from checkout.

## Makeup & freebies (never in the cart)

Makeup (`product.isMakeup` truthy — **not** the category name) is never added to the cart; `addToCart`
refuses it too. Product detail shows no Add-to-cart bar; coverage/availability read-only. A freebie
(`price === 0`) is never added: "Get for free" → `/checkout?mode=buyNow&product=<id>&size=<size_id>&
color=<color_id>&units=1` (ids only, quantity 1, size/colour required; guests use `requireAuth`).

## Capability flags & Top bar

`cartEnabled` (false → flipped on by Add-to-cart) hides Add to cart and gates `/cart`;
`customSizeEnabled` (false) hides custom-size entry; makeup booking stays off. Data cost: one cart read,
one preflight, three logistics calls, one initiate, one verify. TopBar cart badge = sum of units of
available lines from `['cart']` when signed in and `cartEnabled`, hidden at 0.

## States & accessibility

Loading/empty/error/offline; not-approved/out-of-stock; price-changed; no addresses → prompt; invalid
coupon. Payment states per §Payment flow. One `h1`; pickers labelled; status via `accessibilityLiveRegion`; ≥44px targets; two-tone focus; 200% text; color never the only cue.

## Test cases (weighted toward payment safety)

1. Cart populated: one `/getCart`, zero per-item fetches; duplicate add merges and clamps across lines.
2. Excluded lines labelled, never in checkout ids; makeup/freebies never enter the cart.
3. Quantity clamps at stock; update/remove in-flight; empty cart; guest → login.
4. Address from `/currentUser`; states list; forgiving phone; add/edit/delete.
5. Intent validation (bad ids, non-free buy-now, makeup, empty cart); guest redirect keeps the query.
6. Initiate returns one `authorization_url` + `reference`; Pay disabled in-flight; verify + recovery; never infer success from a URL; totals never sent; `/storeTransaction` never called.

## Slices

- **A — Cart (read, change quantity, remove) + Add to cart on product detail:** `cartEnabled` flips on.
- **B — Checkout intent & address:** validates the intent, address picker + add/edit/delete; disabled Pay.
- **C1 — Payment initiate, open Paystack, verify:** persist reference, idempotent verify, state machine.
- **C2 — Recovery:** launch-time re-verification of pending references.
- **D — Coupons & extras:** redeem/pick coupon, `coupon_message`, order-confirmation extras.

**Release gate:** the public release must not ship before Slice C (C1 + C2) is done.

## Questions (answered)

- Free orders: the staging experiment was **not run**, so a final total of `0` keeps Pay disabled with
  "Free orders aren't available yet" (in `backlog.md`, along with unauthenticated verify and picker folding).
