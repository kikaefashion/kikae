# Screen spec — Makeup (`/makeup`)

## Purpose & primary action
A service catalog of makeup services (products where `isMakeup` is truthy). Primary action: open a
service (tap a card) → `/product/[id]` (coverage/availability read-only, "Booking isn't available in
the app yet"). Guests allowed.

## Route & title
`/makeup` is a tab (tab bar/sidebar stays). Title **Makeup | Kikae**. Filter state lives in URL query
params with the same validated/clamped model as Discover — never PII.

## Data
One dedicated query `['products']` → `POST /getProducts` (public, no pagination). The backend has no
`isMakeup`/`filter` param, so services are filtered on the client with the shared `isMakeupService`
helper (`1`/`"1"`/`true`), then to `status === "approved"`. Reused cache — no duplicate request.

## Grid, sort & filters
Uniform 4:5 grid (`useColumnCount`) of `MakeupServiceCard` (name, price, first image). Sort: newest
(id desc). Client-side filters in one pure module (`filters.ts`), never refetch:
- Price range (min ≤ max), State, Area (coverage areas), Offer (home service / studio).
URL params `minPrice`, `maxPrice`, `state`, `area`, `offer`; active filters render as removable chips.

## States
Loading skeletons match the grid; an "N services" count; empty "No makeup services yet"; error + Retry;
offline = cached data + banner; client-side "Load more" (20).

## Tests (tier A)
filter/sort module (each filter, combinations, bad params ignored, URL round trip); `isMakeupService`
helper; Home/Discover exclusion; shares the products cache (one request); one smoke test.
