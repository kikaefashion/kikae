# Screen spec — Profile & account (F9, slice P1)

Scope: the Profile tab, edit details, address management, wishlist, logout and delete
account. Notifications are slice P2 (out of scope). Reuses the checkout address hooks,
schemas and form (no duplication) and the existing image prepare/picker helpers.

## Routes

Outside the tabs (signed-in only, guests → `requireAuth` with `redirectTo`) except the tab:

| Route             | Title                        |
| ----------------- | ---------------------------- |
| Profile tab       | Profile \| Kikae             |
| `/account`        | Account \| Kikae             |
| `/addresses`      | Addresses \| Kikae           |
| `/wishlist`       | Wishlist \| Kikae            |
| `/account/delete` | Delete account \| Kikae      |

## Profile tab

Signed-out: a card with "Log in" and "Create account", then the public links (Fashion news,
Help & support, Settings). Signed-in: a header (avatar from `profilePic` or initials, name,
email as plain text), then: My orders, Wishlist (hidden unless `wishlistEnabled`), Addresses,
Account details, Settings, Fashion news, Help & support, "My store" (only when
`usertype.store_id` exists → `/store/[id]`; vendor dashboard later behind
`vendorToolsEnabled`), Log out. Rows are ≥44 px, labelled, with the destination icon. Cart and
TopBar badges unchanged.

## Account details (`/account`)

Fields exactly as the old app had (fname, lname, phone, dob, photo). Email is READ-ONLY.
"Other names"/gender are out of scope (old edit form had no "other names"; gender's backend
column is UNVERIFIED — see backlog). Phone uses `normalizeNigerianPhoneForSubmit`
(`234,XXXXXXXXXX`). DOB is YYYY-MM-DD, unset = `1970-01-01` → null. Save sends ONLY the changed
editable fields — never `id`-privileged fields (`usertype_id`, `isAdmin`, `status`, `email`,
`deactivate`) — and updates (or invalidates) the `currentUser` cache from the response. Inline
errors, Save disabled while pending, unsaved-changes confirm `Dialog` on leave, success toast.
Photo: reuse `pickImage` + `prepareImage` (longest side ≈512 px, JPEG q≈0.7), reject non-images
and originals >15 MB, preview + Cancel, one request in flight; upload via `/uploadFile` (field
`file`) then set `profilePic` via `/adminUpdateUser`.

## Change password

Old app had it. Fields: current password, new password (shared rules), confirm; autocomplete
attributes; show/hide; never logged; success toast; stay signed in. `/changePassword` does check
`current_password` but is unauthenticated and keyed by client id (recorded in backlog).

## Addresses (`/addresses`)

List screen reusing checkout address hooks, form and delete `Dialog`; default selection; empty
state; same phone handling. No duplicate `/currentUser` request when already cached.

## Wishlist (`/wishlist`)

No working liked-products endpoint (`liked_by_me` pending). The row stays hidden behind
`wishlistEnabled: false`; backlog records the need. When enabled: a uniform `ProductCard`
(`useColumnCount`) grid, empty state "Nothing saved yet" with a Home link, client-side slicing.

## Logout

One `logout()` in the session module: call `/logout` only if implemented (it is not today);
unregister a push token if one exists (none today); clear token + userId; `queryClient.clear()`;
reset every in-memory store (auth flow emails, session mute, checkout/pending selections); remove
owned storage keys EXCEPT non-sensitive preferences (autoplay); then replace the route with the
Profile tab signed-out state.

## Delete account (`/account/delete`)

Plain-language consequences: account + profile removed permanently, cannot be undone; for
`usertype.store_id` owners an extra prominent warning that the store, its products, videos and
orders are affected. Optional reason (old app asked). Typed confirmation (type `DELETE`,
case-insensitive) + final confirm `Dialog`. One request in flight. Body `{ user_id: <real id> }`.
On success run full logout then show "Your account has been deleted." on the signed-out Profile.
On failure inline error + Retry; never log out on failure. Backend deletes user + stores +
products (hard, no auth) — see backlog P0.

## Backlog additions

Email change with verification; notification preferences (P2); linked accounts; account data
export; a language setting; theme override; a "Followed stores" list; download my data; a Profile
header with stats; the vendor dashboard (vendor track).
