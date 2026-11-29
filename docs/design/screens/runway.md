# Screen spec — Runway (`/runway`)

## Purpose & primary action

A vertical short-video feed ("Boomerang" in the old app). Primary action: watch the current video
(autoplay by default); secondary: like, comment, share, shop the look, and the autoplay setting.

## 1. Routes

- **`/runway`** — the Runway tab (replaces the stub). Query params: `v` (video id, validated
  numeric) opens the feed at that video; `store` (UUID, validated) filters the list client-side by
  `store_id`. Titles: `Runway | Kikae`, or `{video title} | Kikae` when `v` is set.
- **`/settings`** — `Settings | Kikae`, a minimal screen: the Playback section only (Profile links
  to it later).
- **`/store/runway_videos/[id]?video=<v>`** — legacy redirect → `/runway?v=<v>&store=<id>`
  (both ids validated; invalid → `/runway`).

## 2. Feed UX

Full-screen vertical paging, one video per page. Phone: full-bleed. `lg`+ : a centered 9:16 column
(max ≈480px) on a neutral surface. Overlays use the solid `scrim` token behind text (no gradients).
Right action rail: **Like, Comment, Share, Mute** with counts. Bottom: store avatar + name (links to
`/store/[id]`), title, description (two lines, expandable), a "Shop the look" row of tagged products
(compact, linking to `/product/[id]`), a thin progress bar. Tap toggles play/pause (plus a visible
pause button); double-tap likes (short heart animation). Web keyboard: Space plays/pauses, ArrowUp /
ArrowDown change video, M mutes, L likes.

## 3. Playback rules

Only the current video plays. At most 3 players exist (previous, current, next); the others are
unmounted and released (player pool). The next video preloads only while the current one is playing
and the autoplay setting allows it. Pause when the tab loses focus, the app backgrounds, or the web
page hides. The first video starts after the first frame is ready (a skeleton before it). A failing
video shows an inline "Couldn't play this video" with **Retry** and **Next**. Videos loop. Sound:
native starts **unmuted** (device volume, respects the iOS silent switch, `audioMixingMode`
`mixWithOthers` so it never takes over other audio); web starts **muted** (browser policy) with a
visible unmute button. A mute toggle remembers the user's choice for the session.

## 4. Autoplay setting

A preferences store (key `autoplay`: `always | wifi | never`, default `always`) using the session
storage pattern (SecureStore native, localStorage web; only this non-sensitive value). Wi-Fi mode
uses NetInfo (`type === 'wifi'`). With `never` or OS reduced-motion, the video shows a large play
button and nothing plays until tapped. The Settings screen is a radio group; the Runway header has a
shortcut to it.

## 5. Like

Liked state is derived from `likes[]` with ONE helper (ids compared as numbers). Guests go through
`requireAuth` with `redirectTo` (including `?v`). `canUnlikeRunway` is **true** — the client calls
the idempotent `/runway/like` or `/runway/unlike` by its intended state (UNVERIFIED-CODE contract);
the response `{ liked, total_likes }` is the authority for the cached liked state and `likes_count`
(never optimism alone). Optimistic update of the cached video; one in-flight request per video (a
map); rollback + toast on failure; never overwrite the optimistic like with a stale refetch.

## 6. Comments

A `Sheet` (phone: bottom sheet; lg: dialog) shows the embedded `comments[]` from the list (never
calls `/getRunwayComments`), newest first, with user name, avatar and relative time, and a composer
(plain text, max 1000 with a counter, trimmed, send disabled while empty/in-flight). Optimistic
append of the returned comment (user included) with a pending state and Retry on failure; the
keyboard never covers the composer. Guests may read; writing goes through `requireAuth`. Replies are
one level deep via `parent_id` (a Reply action shows "Replying to {name}"; replies render indented).
Deletion is fast-follow. Never log comment text.

## 7. Share

Native uses the Share API (title + link); web uses `navigator.share` when available, otherwise copies
the link and toasts "Link copied". The link is `${appUrl}/runway?v=<id>` where `appUrl` is
`EXPO_PUBLIC_APP_URL` (validated optional https URL) with fallback `https://www.kikae.com.ng`. No
tracking parameters.

## 8. Data & performance

The schema declares ONLY `id, store_id, url, compression_status?, title, description, created_at,
likes_count, comments_count, products[{ product: id, name, price, old_price, status, units, isMakeup,
thrift, media[0].url }], comments[{ id, user_id, parent_id, comment, created_at, user: id, fname,
lname, profilePic }], likes[{ user_id }]`. `compression_status` is an optional string and is **not**
filtered on (real payloads contain `compressed` and `skipped`, both play; unknown/missing statuses
never hide a video — UNVERIFIED-CODE). Everything else (shop owners, subscriptions, other videos,
ratings, reviews, store_products, sizes) is dropped by the parser. The list query key is `['runway']`,
staleTime 5 min, no refetch on focus, enabled only while the tab is focused. Backlog: slim endpoint,
pagination, thumbnails/posters, HLS, captions, PiP, and a store Runway tab.

## 9. Accessibility

Each video is a labelled group (title, store); action buttons labelled with counts ("Like, 12 likes",
"Comment, 3 comments"); a visible pause control (WCAG 2.2.2); reduced motion honored; the comments
sheet follows the `Sheet` focus rules; contrast on the `scrim` checked with the tokens; 44px targets;
200% text.
