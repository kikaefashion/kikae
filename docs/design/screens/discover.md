# Screen spec — Discover (`/discover`)

## Purpose
Category-first exploration plus text search. Two modes live on one tab: **browse** (the category
tree) and **results** (a product grid from a category drill-down or a text search). Home is
image-first; Discover is category-first, so the two never duplicate each other.

## Routes & titles
- `/discover` is a tab (keeps the tab bar/sidebar). All state lives in URL query params so a
  refresh or shared link restores it — never PII.
- Params: `q` (search text), `category` (product category id), `sub` (subcategory id), `type`
  (product type id), `sort`. Home sends `categoryId` — treated as an alias of `category`. A
  transient `focus=1` (from the TopBar icon) autofocuses the search input.
- Titles: browse = **Discover | Kikae**; search (`q` present) = **Search | Kikae**.

## Browse (category tree)
- Tree from `GET {apiUrl}/v2/categories` (nested `subcategories → productTypes`), keyed by `id`
  (names repeat across parents — never key by name). Query `['categories']`, staleTime 24 h, no
  refetch on focus.
- Drill-down category → subcategory → type. Back steps up one level (type → sub → category → root)
  by removing the deepest param. Long names wrap/truncate; an empty category shows an empty state.
  Home's `categoryId` opens that category's results.

## Results (product grid)
- Uniform 4:5 grid: `useColumnCount`, `FlatList` `numColumns` remounted by `key`; **masonry is
  FAST-FOLLOW** (perf). Reuse `ProductCard` + its heart exactly as Home (`useLikeProduct`,
  `resolveHeartAction` — the like logic is untouched).
- Client-side slicing in chunks of 20 with "Load more" (the search endpoint returns ≤20 today and
  has no pagination).
- Store results (`id`, `name`, `logo`) render as a short horizontal row linking to `/store/[id]`.

## Search
- `POST {apiUrl}/searchProducts` `{name}` (plus `product_category_id` for category results) →
  `{status, message, data: {products, stores}}`. Products match `name` (LIKE) only; stores match
  name/description/address/area or product name. Both may be `null` when empty.
- Min **2 chars**, **300 ms debounce**, stale requests aborted (`AbortSignal`), previous results
  stay visible while new ones load (`keepPreviousData`). The input is a `SearchBar` with a clear
  button. TopBar icon → `/discover?focus=1`; on lg+ the TopBar shows the `SearchBar` itself.
- Search text is user input: never logged, rendered as plain text only.

## Sort (client-side, no refetch)
Applied over the returned set. Options: **Newest** (id desc, default), **Top rated** (avg rating
desc), **Price low→high**, **Price high→low**. "Most popular" is deferred (needs `views`/
`likes_count`, outside the card schema).

## Filters (launch)
Client-side over the returned result set — applying a filter never refetches. The filters the
old app shipped (verified against `filterProducts.ts` → `POST /filterProducts`) are **price
range**, **rating** and **thrift**; **color** and **size** are deferred to fast-follow — the
search endpoint returns no colour/size data and ignores those params (see backlog).

| Filter      | Control                           | Runs   | URL params             |
| ----------- | --------------------------------- | ------ | ---------------------- |
| Price range | two numeric inputs (₦, min ≤ max) | client | `minPrice`, `maxPrice` |
| Rating      | chip row (2★ / 3★ / 4★ & up)      | client | `minRating`            |
| Thrift      | Switch                            | client | `thrift=1`             |

- **State:** every active filter lives in URL query params alongside `q`, `category`, `sub`,
  `type` and `sort` (the same params model as D1), so refresh or a shared link restores it.
  Values are validated and clamped when parsed — a bad or out-of-range param is ignored, never
  crashes. Never PII.
- **UX:** a **Filters** button showing a badge with the active count; a chip row of active
  filters (each removable) with **Clear all**; a live **"N results"** line (announced politely);
  **Apply** / **Reset** inside the sheet. Filters persist when the category or the search text
  changes (the old app never reset them); they clear only via Reset / Clear all / Clear filters.
- **Empty state:** when filters leave no results, show **"No products match your filters"** with
  a **Clear filters** action.

## Launch vs fast-follow
| Launch (D1+D2)                                     | Fast-follow                        |
| -------------------------------------------------- | ---------------------------------- |
| category drill-down, text search, sort             | masonry (perf)                     |
| filters: price range, rating, thrift (client-side) | color & size filters (server-side) |
| uniform grid, Load-more slicing                    | image search (D3)                  |
|                                                    | recent searches                    |
|                                                    | saved filters, price histogram     |

## States
Loading skeletons match the layout. Empty = "No products found" + clear-search action (search) or
an empty category state (browse). Error = `ErrorState` + Retry. Offline = cached results + the
existing offline banner. **Guests allowed** (browse + search are public).

## Tests (tier A)
schema privacy (store-owner fields never reach state); debounce + min length; stale response never
overwrites newer; sort is client-side (no request); URL params round-trip (refresh restores state);
Home `categoryId` opens a category; key-by-id with duplicate names; Load-more slicing; guest
browse; one smoke test per screen; Playwright: open a category then search; unmocked request fails.
