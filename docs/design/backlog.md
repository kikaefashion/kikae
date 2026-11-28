# Kikae — Post-rebuild backlog

Items deferred until after the monochrome rebuild. Each item lists the affected feature and
what would change. None of these are in scope for the first rebuild pass.

## Home feed

- **Persisted query cache** — persist the `['home']` payload so a cold start goes straight to
  cached content offline (today offline only works once data has been fetched in-memory).
- **Slimmer `customer/v2/home` payload** — the backend returns unused keys (sponsored, fashion
  news, runway videos) plus per-store private fields; trim them server-side.
- **Sponsored rail** — render a sponsored products rail once the backend provides real data (the
  `sponsored_limit` is pinned to 0 today).
- **Vendor highlights row** — add a stores row when the backend provides store data on the home
  payload.
- **Made in Nigeria filter** — a made-in-Nigeria discovery filter/surface once the backend exposes
  the flag reliably.
- Home sections for Made in Nigeria, Beauty and Hair (own endpoints): deferred; revisit after Discover, lazy-loaded, ideally with a limit param.

## Discover & search

- **Server-side pagination** — `/searchProducts` (`ProductController::sort`) hard-caps products at
  20 (`->limit(20)`); add real pagination so "Load more" can page through the full result set.
- **Server-side filtering** — the search endpoint only filters products by `name` and
  `product_category_id`; subcategory/type are filtered client-side today. Push these (and
  price/rating/size/color) server-side.
- **Color & size filters (deferred from launch)** — the old app sent `color` and `size` to
  `POST /filterProducts`; the rebuild's `/searchProducts` returns no colour/size data and
  ignores those params, so they can't run client- or server-side today. Add them once the
  search endpoint supports them (server-side filtering).
- **Saved filters** — persist a named set of active filters (never search text or filter values
  beyond the URL params).
- **Price histogram** — a price-distribution bar behind the price-range inputs.
- **Search indexing** — name/description/store/area are `LIKE %…%` scans; add indexes (or full-text)
  once the catalog grows.
- **Search by store** — stores are matched only via name/description/address/area or product name;
  add a dedicated store search surface.
- **Product counts in categories** — `/v2/categories` returns no counts (unlike
  `/customer/discovery/categories`); add `product_count` so the tree can show availability.
- **"Most popular" sort** — needs `views`/`likes_count` in the schema (client-side sorts are
  newest/rating/price only today).
- **Masonry results** — variable-height image grid (perf fast-follow).
- **Recent searches** — persist a small recent-search list (never logs search text server-side).
- **Image search: multiple photos** — allow searching with more than one reference image.
- **Image search: cropping before search** — crop the photo before upload.
- **Image search: search from a product image** — start image search from an existing product photo.
- **Image search: recent photo searches** — a short in-memory list of recent photo searches.
- **Image search: server-side upload size + rate limit** — `/products/image-search` has no explicit
  size/mime/rate limit in code (relies on PHP `upload_max_filesize`/`post_max_size`); add one.
- **Image search: privacy-policy note** — the backend stores the uploaded image on the `public` disk
  and sends it to OpenAI; add copy/link to the privacy policy before public launch.

## Product detail

- **Reviews screen** — a read-only review list fed by `/getReviews`.
- **Comments screen** — a read-only threaded comment list fed by `/getProductComments`.
- **Write a review** — the create-review form (rating + comment).
- **Write a comment** — the add/reply comment form.
- **Share** — re-add the share action (web `navigator.share` / native sheet) once a canonical
  product URL strategy is chosen.
- **Related products** — render a "Suggested products" rail once an endpoint is decided.
- **Report product** — a report flow once the trust/safety requirements are settled.
- **Fullscreen image zoom** — pinch/zoom and a fullscreen lightbox (deferred from the gallery).
- **Makeup booking** — a booking flow for `isMakeup` products (coverage + availability are read-only
  today).

## Storefront

- **Runway tab** — shipped: the storefront Runway tab now renders the store's videos as text rows
  (no thumbnails yet — see Runway section) via `POST /getBoomerangs {store_id}`.
- **Vendor tabs (Dashboard, Orders, Banks)** — owner-only tab-strip entries behind
  `vendorToolsEnabled: false`; their content is built by the vendor track.
- **Per-tab product count** — show a count per tab (Products / Makeup) once the counts are
  cheap to derive from the single product list.
- **Store share** — re-add the share action (web `navigator.share` / native sheet) once a
  canonical store URL strategy is chosen.

Owner-only tab visibility is UX only — the vendor endpoints (orders, banks) have no
authorization, so the real protection is the backend release gate below.

## Makeup (F6)

- **M2 — Makeup booking** (separate slice, not built here). The old flow (captured during F6
  gathering): product detail "Book service" (`ProductFooter.tsx`) → requires login →
  `/checkout/confirmation/makeup/[id]` → `GET /getProduct/{id}` + `POST /getAvailability
{product_id}` → service-type modal (Home picks a `coverages[].area` + transportation fee, or
  Studio) → date/time → `POST /payments/initiate` (Paystack) → `GET /payments/verify/{ref}` →
  `POST /storeTransaction`. Needs: availability slots, payment (Paystack) wiring, and backend
  authorization (the booking endpoints are unauthenticated / trust a client `user_id`).
- **Dedicated services endpoint** — a `/makeup-services` (or similar) endpoint returning packages
  with coverage/availability, plus server-side filtering and pagination (today the client filters
  the whole `/getProducts` list and paginates in memory).

## Custom orders (F13)

- **Customer cancellation** — allow the customer to cancel a custom order before the vendor
  starts production (new state + transition; needs a new endpoint or an extension of
  `/updateOrder`).
- **Dispute path** — a formal raise/respond/resolve flow when customer and vendor disagree.
  (Backend scan: reject → refund is **not implemented** — `/approveCustom` only sets `approvedCustom`
  and does not refund on decline.)
- **"In production" stage** — split the current gap between "approved" and "ready_for_delivery"
  so the customer can see the order is being made.
- **Delivery deadline** — show an estimated/agreed delivery date on the order and stepper.
- **Customer receipt confirmation before `settled`** — require the customer to confirm receipt
  before the order moves to `settled` (today `settled` is customer-triggered for makeup, and
  auto-set by an hourly console command for delivered orders — **not** vendor-triggered).
- **Who triggers `settled` / vendor payouts** — **answered**: `settled` is set by (1) the customer
  (makeup, via `/updateOrder` from `service_pending`) and (2) the hourly `order:settlement` console
  command (auto-settles `delivered` orders past `settle_in`). Vendor balance is credited at payment
  verification, not delivery; withdrawal is gated on settlement (`withdrawable_balance =
store.balance − unsettledAmount`). See `docs/backend-findings.md` (Backlog check).

## Customer Orders

- **Multi-item grouping / "+N more"** — the backend returns one order per line (a single
  `item`), so the list is one row per order and "+N more" never renders. Group by
  `transaction.id` once a multi-item order is confirmed.
- **Return-item `/returns` semantics UNVERIFIED** — `refund_method` is hard-coded `"wallet"`;
  the response shape and refund behavior are not captured. Confirm before widening.
- **Settled-order stepper flow** — the DTO carries no `isMakeup` flag, so a `settled` order
  can't be disambiguated between the standard and service flow; today it renders the standard
  flow. Needs an order-kind flag server-side.
- **Order read IDOR (authorization risk)** — `/getUserOrders`, `/getStoreOrders`, `/getOrders`
  and `/createOrder` are unauthenticated and unowned (any caller can read any order by id or
  `user_id`, or create an order with a spoofed `user_id`/`price`). `updateOrder` and `/returns`
  are `auth:sanctum` with ownership checks. See `backend-findings.md` §5.
- **Custom orders entry (F13)** — reserved behind `customOrdersEnabled: false` (separate
  feature, not built here).

## Messaging (F14)

- **Real-time messaging over WebSockets** — today the backend only offers SSE (`/sse/messages`)
  - FCM push; once WebSockets are added, swap the HTTP `MessagesTransport` for a WebSocket transport
    behind the same `useMessages(threadId)` interface (screens unchanged). Removes the manual-refresh
    model.
- **Conversation list, unread counts, read receipts, attachments, order linking** — all
  "needs confirmation": build the UI shells so they appear when the backend adds support, but
  no endpoints are invented here.

## Trust & social

- **Vendor verification badge** — a verified-vendor signal needs a backend field; do not invent one
  (see `design-principles.md` Trust & clarity).
- **Save boards / collections** — Pinterest-style saving beyond the current wishlist.
- **Story-style vendor highlights** — the stores row is currently static circles; auto-playing
  highlights are a later enhancement.
- **Push notifications for messages** — **supported**: `/createMessage` sends FCM push to the
  recipient's `device_tokens` (no change needed).

## Payments (F8)

- **P0 release gate — Paystack webhook** — a payer who closes the browser before the redirect is
  charged with no order; the backend must confirm payment via a Paystack webhook so the client redirect
  is only a status view, never the authority.
- **P0 release gate — allowlisted `callback_url`** — `initialize` must validate the `callback_url`
  against an allowlist of known origins so web users return to the app after Paystack.
- **P0 release gate — outcome signal / orders endpoint** — the Orders screen needs either an outcome
  signal on the return or `orders-by-reference` / `recent-orders` (`/getUserOrders`, authenticated).
- **P0 release gate — `processed` only on terminal outcomes** — `/payments/verify` must set `processed=1`
  only on terminal Paystack outcomes and return the original outcome for an already-processed reference.
- **P0 release gate — stop debug-logging initiate responses** — remove any backend debug logging of the
  `/payments/initiate` response (`reference` + `authorization_url` are secrets).
- **P0 release gate — confirm `amount_expected` units** — confirm whether `amount_expected` is naira or
  kobo before relying on it client-side.
- **Customer Orders screen** — next slice (replaces the ComingSoon `/orders` stub).
- **Server-side stock check at initiate** — `/payments/initiate` only re-checks stock for `cart_ids`
  (`PaymentController.php:164-174`); the `products[]` path is not stock-checked. Verify still decrements.
- **Free orders** — the zero-amount experiment was not run, so a final total of `0` keeps Pay disabled
  with "Free orders aren't available yet" until the experiment settles the server flow.
- **Fold the delivery pickers** — consider one `/getPayment` payload (state→area→logistic) to cut
  round-trips.
- **Stock running out between preflight and verify** — ask the backend how mid-flow stock loss is
  handled (verify decrements stock).

## Freebies

- **Per-user freebie claim limit** — enforce server-side (the client must not be the guard).
- **`freebieExpires` handling** — a store field present in samples as `"0"`; semantics UNVERIFIED.
- **Claimed freebie history** — a per-user list of claimed freebies (analogous: makeup booking).

## Content (F11 — Help & legal, F12 — Fashion news)

- **Home news rail** — render a small rail from the existing home payload's `fashion_news`
  (the home endpoint already supports `fashion_news_limit`; today the app pins it to `0`).
- **Related articles** — a "Suggested" rail once a related-by-category/keyword endpoint is decided.
- **Article search & categories** — the list endpoint accepts `search`; add a search surface and
  category filters (no categories exist on the model yet).
- **News push notification** — once device-token + notification plumbing is settled.
- **FAQ search** — a client-side FAQ filter once the question set grows.
- **In-app chat support** — the backend has no support/contact endpoint; needs a new endpoint.
- **Localized legal text** — per-locale terms/privacy once localization lands.
- **Server endpoint for legal text & FAQ** — so they update without a release (today both are
  static app files).
- **Lighter news list endpoint** — the list returns full `content` per item; add a slim list (or a
  `fields` param) so the list payload stops carrying article bodies.
- **Public privacy-policy URL for store listings** — UNVERIFIED; old native Settings opened
  `https://kikae.com.ng/privacy` (fallback origin `https://www.kikae.com.ng`). Confirm before
  submitting to the stores.
- **Refund / Return / Cookie legal docs** — the old Settings also linked these; only Terms and
  Privacy are in scope for the first pass.

## Checkout & addresses

- **Set-default shortcut** — one tap to make an address default without opening the edit form.
- **Address nicknames** — a user-chosen label (e.g. "Home", "Work") alongside the street address.
- **Map pin** — drop a pin / pick a location instead of typing the address.
- **Address autocomplete** — place search to fill the address fields.
- **Server-side address limit** — cap the number of addresses a user can store (client must not be the guard).
- **Fold the delivery pickers into one payload** — a single endpoint returning state/area/logistic so
  checkout makes one call instead of the three-call chain.
- **Cache the delivery lists** — cache states (24h) and areas/logistics per parent with long stale
  times and a manual refresh; today they are read fresh per session.
- **Unsupported-state waitlist** — when a chosen address' state has no delivery, offer a waitlist /
  notify-me instead of a dead end.

## Typography

- **Self-hosted, subset woff2 web fonts with preload** — today Poppins loads at runtime as full TTFs;
  self-host a subset (Latin + `₦`) as woff2 with `preload` + `font-display: swap` to cut the web font
  data cost further.
- **`expo-font` config plugin** — embed the three Poppins weights in native production builds via the
  config plugin, avoiding the runtime `useFonts` load and the splash hold on native.
- **Revisit the fourth weight** — Poppins ships 300 and 600 too; add one only if a real design need
  (e.g. 600 for small bold labels) justifies the extra file size.

## Runway (F5)

Fast-follow (after the first Runway pass):

- **Home runway rail** — a horizontal rail of runway videos on Home (the old app's
  `HomeRunwayVideos`), reusing this feed's list filtered to a handful.
- **Store Runway tab** — flip `storeRunwayEnabled` on and render the store's videos by filtering this
  feed by `store_id` (reuses the feed + list endpoint via `getStoreBoomerangs`).
- **Web chevron buttons** — visible up/down buttons (the old web app had them) in addition to the
  keyboard arrows.
- **Comment deletion** — the backend has `POST /deleteRunwayComment` (owner-only); add the delete UI.
- **`getRunwayComments`** — fresh comment fetch (today the sheet reads the embedded `comments[]`).
- **Thumbnails / posters** — the backend has none; add them to avoid a blank frame before the first
  frame renders.
- **Slim runway payload** — the storefront Runway tab needs only `id, store_id, title, description,
created_at, likes_count, comments_count`; trim the embedded `products/comments/likes` for that
  list query.
- **`searchBoomerangs`** — a runway search surface.

Backend items:

- **P0 — runway auth** — `/runway/like`, `/runway/unlike`, `/runway/like/toggle`, `/runway/likes`,
  `/storeRunwayComments`, `/updateRunwayComment`, `/deleteRunwayComment` have no auth and trust a
  client-supplied `user_id` (spoofable; the "owner" check on update/delete is the same client id).
  The app sends the real signed-in id via the identity module and treats server checks as
  non-authoritative, but the backend must enforce `auth:sanctum` + ownership.
- **Confirm `compression_status`** — the backend repo copy predates the deployed one; confirm the full
  value set and whether `url` is always the playable file (today the app treats all statuses as
  playable and does not declare the size fields).

## Testing & tooling

- **Route smoke tests (Playwright)** — once Playwright is set up in CI, add real browser smoke
  tests asserting `/`, `/explore`, and `/design-system` load directly, survive a web refresh (SSR
  deep-link), and browser back works. Today these routes are guarded only by a structural test
  (`src/__tests__/routing.test.ts`), not a live render.

## Auth (F1b)

Fast-follow (after the rebuild):

- **Google sign-in (native + web)** — out of scope for F1b; restore behind a flag. `/social-login/google`
  is confirmed to return `token` + `user` in one round-trip.
- **Onboarding route** — first-run carousel (`/onboarding`, R2).
- **Forgot / reset password** — `/forgot-password` + `/reset-password` (R2).
- **Legal routes** — terms/privacy/cookie pages; the register acceptance line links are stubs until
  Help & legal screens land.

UX-only mitigations already applied (the app cannot fix the backend):

- Generic wrong-code message and a 60s resend cooldown (no expiry claim — the OTP has no expiry).
- Generic forgot-password response (no account-existence disclosure).
- Zod schemas strip `code`, `email_verification_code` and other private user fields so they never
  reach state or logs.

Security observations (backend work — see the gate below):

- `/updatePassword` resets any account by client `id` with no code/current-password check.
- `/forgotPassword` resets the password immediately (no OTP) and reveals account existence.
- Verification/reset OTPs have no expiry or throttle (only the global 200/min).
- `sendCode` / `sendEmailVerificationCode` enumerate accounts via distinct messages.
- `code` / `email_verification_code` are serialized on `/currentUser` (and on `sendCode`/`verifyCode`).

---

## Profile & account (F9)

- **P0 — `deleteUserAccount` must require auth + ownership + re-authentication** — today it is
  unauthenticated, takes a client-supplied `user_id`, and hard-deletes the user **and their
  stores and products** (`UserController::deleteUser`, `backend-findings.md:195,1229`). Define
  vendor data handling before the store release (must a vendor close/transfer their store first?).
- **P0 — Google Play data-safety form** — provide a web page for data-deletion requests and
  confirm the store policies' current text before submission.
- **Email change with verification** — today `/adminUpdateUser` overwrites `email` with no
  verification (`backend-findings.md:1228`); the app keeps email read-only until this exists.
- **Wishlist (liked_by_me + liked-products endpoint)** — `/getProductLikes`/`/likeProduct` are
  add-only with no product-detail list; `wishlistEnabled: false` until `liked_by_me` and a liked
  products endpoint land (`backlog.md` Likes §d).
- **Change password hardening** — `/changePassword` checks `current_password` but is
  unauthenticated and keyed by client `id` (`backend-findings.md:1237-1239`).
- **Notification preferences** (P2), **linked accounts**, **account data export / download my
  data**, a **language setting**, a **theme override**, a **"Followed stores" list**, a
  **Profile header with stats**, and the **vendor dashboard** (vendor track).
- **Photo upload limits** — `/uploadFile` has no size/mime/rate limit in code
  (`backend-findings.md:623-665`).
- **"Other names"/gender** — the old edit form had no "other names" field and gender's backend
  column is UNVERIFIED; add only once the schema is confirmed.

## Backend work after rebuild (prioritized)

**Minimum security gate — ordered tiers (each tier gates the next):**

**(a) Account takeover (P0 — block release):**

- `/updatePassword`, `/forgotPassword`, `/adminUpdateUser`, `/deleteUserAccount`, `/getUser` (by
  email): add `auth:sanctum` + ownership.
- `/updatePassword` must require the OTP from `/sendCode`/`/verifyCode` (or `current_password`) and
  be scoped to the authenticated user; add OTP expiry + attempt throttling.
- Rotate the hard-coded config secrets (`config/database.php:53`, `routes/web.php:27`).
- Hide `code`, `email_verification_code` and `provider_id` in the User serialization (they are
  currently returned by `/currentUser`; the app already strips them client-side, but the backend
  must stop exposing them).

**(b) Money & personal data (P0 — block release):**

- Addresses (CRUD), orders (`/createOrder`, `/getUserOrders`, `/getStoreOrders`, `/getOrders`,
  `/approveCustom`), cart reads/mutations, banks and transfers, `/userBalance`: add `auth:sanctum`
  - ownership.
- Restrict CORS from `*`.
- **Payment verify correctness** — `/payments/verify/{reference}` must set `processed=1` only on
  **terminal** Paystack outcomes (success), and an already-processed reference must return the original
  outcome (`success`/`failed`) instead of a blanket `success:true` (`PaymentController.php:505-512` sets
  `processed=1` on failure; `:475-481` then reports "already processed" as success).
- **Validate `callback_url` against an allowlist** — `initialize` stores any `callback_url` the client
  sends (`PaymentController.php:62,370`); validate it against an allowlist of known origins.
- **Webhooks as the source of truth** — move final settlement off the client redirect onto a Paystack
  webhook so the client's verify is only a status view, not the authority.

**(c) The rest (P1 — before public trust):**

- Likes, reviews, ratings, comments, follow, and messaging **including SSE**. Note: **`EventSource`
  cannot send an `Authorization` header** — SSE auth needs a query-string token or cookie.
- Remove/fix dead routes: `/payments/pending`, `/storeTransaction`, `/get-users-token`,
  `/maintanance-status`.
- Resolve schema drift and add the missing `payments`, `device_tokens`, `reviews` create-migrations.
- Return a machine-readable error code for login failure (e.g. `unverified`).

**(d) Likes**
-Likes (needs backend): (1) when a valid Bearer token is sent, GET /getProduct/{id} and customer/v2/home return liked_by_me (boolean) per product, plus likes_count, and drop the likes[] array (it exposes every user's id and bloats the payload); (2) like is idempotent; (3) support unlike. Until then the heart may misbehave.

**Later (post-release):** pagination, unlike, conversation list/unread/read-receipts, image
resizing/CDN, structured area/LGA, login rate-limiting, order dispute/cancellation states,
`/searchProducts` `{products, stores}` shape.

> Full evidence in `docs/backend-findings.md` (Account-takeover surface · Required doc updates).
