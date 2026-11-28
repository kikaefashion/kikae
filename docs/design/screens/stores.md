# Screen spec — Storefront (`/store/[id]`)

## Purpose & primary action

Read one store's catalog: a header (cover, avatar, stats, contact), a tab strip, then the
selected tab's content. Primary action: Follow (guests go through `requireAuth`).

## Page template

Single column that scrolls as one page: hero header, tab strip, then the active tab's grid.
`ScreenHeader` (back) heads the page; document title `{store name} | Kikae`. The route lives
outside the tabs, so the tab bar/sidebar is hidden and the TopBar stays.

## Tab strip (S2)

A tab registry (id, label, route param, visibility rule, flag) drives the strip. Order:

| id        | label     | param      | visibility | flag                 |
| --------- | --------- | ---------- | ---------- | -------------------- |
| products  | Products  | products   | always     | —                    |
| makeup    | Makeup    | makeup     | always     | —                    |
| runway    | Runway    | runway     | always     | `storeRunwayEnabled` |
| dashboard | Dashboard | dashboard  | owner only | `vendorToolsEnabled` |
| orders    | Orders    | orders     | owner only | `vendorToolsEnabled` |
| banks     | Banks     | banks      | owner only | `vendorToolsEnabled` |

- The active tab is the URL query param `tab` (default `products`; an invalid value is
  ignored). Refresh and shared links restore it. Switching tabs replaces the param — never a
  push — so Back leaves the store.
- Tabs hidden by flag or visibility are not rendered at all; if only one tab is visible the
  strip is hidden.
- **Owner rule:** a tab with owner-only visibility renders only when
  `currentUser.usertype.store_id` equals the viewed store id (compared as strings). This is
  UX only — server-side authorization is the real protection (backlog.md backend gate: the
  vendor endpoints have no authorization).

## Tabs

- **Products:** the store's approved products where `isMakeup` is falsy (shared boolean
  helper). Empty state "No products yet".
- **Makeup:** the same list where `isMakeup` is truthy — no extra request. Empty state
  "No makeup services yet".
- Both use the existing storefront sort and render as a uniform 4:5 grid
  (`useColumnCount`): `ProductCard` for products, `MakeupServiceCard` for services.
- **Makeup cards** are read-only service cards (name, price as the old card showed it, the
  first image) linking to `/product/[id]` — coverage and availability are already read-only
  there. No Add to cart and no booking ("Booking isn't available in the app yet" lives on the
  product page). One reusable `MakeupServiceCard` in `src/components/ui`.
- **Runway:** enabled behind `storeRunwayEnabled` (now `true`); lists the store's videos as text
  rows (play icon, title, description, likes/comments counts, relative date) loaded with
  `POST /getBoomerangs {store_id}`; tapping opens `/runway?v=<id>&store=<storeId>`. No thumbnails
  exist yet (backlog).
- **Dashboard / Orders / Banks:** registered but hidden until the vendor track builds them.
