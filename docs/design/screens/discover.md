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

## Image search (D3)

Search by photo uploads an image to find visually similar products. The state lives **in memory
only** — it is never in the URL (a photo cannot be a query param, and a refresh returns to normal
Discover). The image is never persisted, logged or kept after the search; temporary files are
removed.

### Contract (UNVERIFIED-CODE)

- `POST {apiUrl}/products/image-search` (public, no auth) → `ProductImageSearchController::search`.
- **Body:** `multipart/form-data`, a single field `image` (Laravel `required|image`). Native sends
  `{ uri, name, type }`; web sends a `Blob`. The app prepares JPEG (`image/jpeg`) before upload.
  No other fields.
- **Size limits:** the client rejects originals over **15 MB** before processing. The backend has
  no explicit size/mime rule in code — it relies on PHP `upload_max_filesize` / `post_max_size`.
- **Response (success):** `{ success: true, products: [...], message }` — `products` is a top-level
  array of Product records, **not** wrapped in `data`, with **no `stores`**. Empty `products` means
  no results.
- **Response products differ from text search:** the controller uses
  `without(['shop','ratings','reviews','likes','sizes','locations','coverages'])` and
  `with(['media','product_category','product_subcategory','product_type'])`, so each product has
  `id, name, price, old_price, units, thrift, media, product_*_id, product_*` relations but **no
  `shop`, `ratings` or `likes`**. The card therefore shows no vendor/rating and an always
  "Add to wishlist" heart (the heart still likes by product id).
- **Failure responses:** `{ success: false, error: { code, message } }` HTTP 422 (AI failed, or
  `NO_FASHION_ITEM` when no fashion item is detected); Laravel validation 422
  `{ message, errors: { image } }`.
- **Privacy:** the backend **stores** the uploaded image on the `public` disk
  (`->store('search', 'public')` → `storage/search/`) and sends it to **OpenAI**
  (`api.openai.com/v1/responses`, model `gpt-5.4-mini`) for analysis and ranking. The image is
  therefore NOT "not saved" — the in-app notice is worded accordingly and a privacy-policy note is
  fast-follow (backlog).

### Flow

- A **camera button** ("Search by photo", 44 px target) sits next to the search input. On phone it
  opens a `Sheet` with **Take photo** / **Choose from library**; on web it opens the file chooser
  directly (no camera). Camera/library permission is requested only when that option is tapped.
- The selected image is resized + compressed on-device before upload: JPEG, longest side ≈1024 px,
  quality ≈0.7, converting HEIC. Originals over 15 MB or non-image files are rejected before
  processing.
- A **preview with Cancel** shows while uploading; one upload at a time (synchronous in-flight lock).
  Cancel aborts the request and deletes the temp file; leaving the screen aborts too. Retry never
  re-picks — it reuses the prepared image.

### Results

- The same uniform 4:5 grid + `ProductCard` as text search, under a header **"Similar to your
  photo"** with a small thumbnail and a **Clear** button. Clearing restores normal text search.
- States: loading skeleton, **"No similar products found"** (try-again + a text-search link),
  network/server error (Retry reuses the prepared image), permission denied (explanation + **Open
  Settings**). Results and errors are announced through a polite live region. Guests allowed.
- A short one-time notice before the first upload: "Your photo is sent to Kikae to find similar
  products." iOS limited photo access works.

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
| uniform grid, Load-more slicing                    | recent searches                    |
| image search (D3)                                  | saved filters, price histogram     |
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
