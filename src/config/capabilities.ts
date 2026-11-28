/**
 * Feature capabilities that the backend does not support yet.
 *
 * Every flag is `false` today; screens degrade gracefully through these flags
 * and flip on when the backend adds the capability. See
 * `docs/backend-findings.md` (Required doc updates / Frontend API-client rules).
 */
export interface Capabilities {
  /** Product/store "unlike" — no `like:false`/DELETE route exists server-side. */
  canUnlike: boolean;
  /** Server pagination — the backend returns full lists with no paging. */
  hasPagination: boolean;
  /** Server image resizing/CDN width params. */
  canResizeImages: boolean;
  /** Messaging conversation list / unread counts. */
  hasConversationList: boolean;
  /** Google sign-in (F1b) — wired in a later task. */
  googleSignIn: boolean;
  /** Add to cart + cart screen — flipped on by the cart slice. */
  cartEnabled: boolean;
  /** Custom-size order entry — deferred (F13). */
  customSizeEnabled: boolean;
  /** Custom orders list/detail entry — deferred (F13); hidden behind this flag. */
  customOrdersEnabled: boolean;
  /** Storefront Runway tab — deferred until the Runway feature (F5) exists. */
  storeRunwayEnabled: boolean;
  /** Storefront owner-only vendor tabs (Dashboard, Orders, Banks) — vendor track. */
  vendorToolsEnabled: boolean;
  /** Wishlist screen + Profile "Wishlist" row — needs liked_by_me + a liked-products endpoint. */
  wishlistEnabled: boolean;
}

export const capabilities: Capabilities = {
  canUnlike: false,
  hasPagination: false,
  canResizeImages: false,
  hasConversationList: false,
  googleSignIn: false,
  cartEnabled: true,
  customSizeEnabled: false,
  customOrdersEnabled: false,
  storeRunwayEnabled: true,
  vendorToolsEnabled: false,
  wishlistEnabled: false,
};
