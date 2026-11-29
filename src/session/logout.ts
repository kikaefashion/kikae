import type { QueryClient } from '@tanstack/react-query';

import {
  clearPendingLoginBanner,
  clearPendingLoginEmail,
  clearPendingResetEmail,
  clearPendingVerificationEmail,
} from '@/features/auth/verification-flow';
import { resetSessionMuted } from '@/features/runway/session-audio';

import { endSession, setGuest } from './session-store';

/**
 * Full sign-out reset, in order:
 *   1. No `/logout` endpoint is implemented (the old app never called one) and
 *      no push token exists in this build, so neither step is needed.
 *   2. `endSession` clears the stored token + userId and the in-memory session,
 *      sets the status to signed-out and clears the guest flag.
 *   3. The user is re-marked as a guest so the signed-out Profile tab (and guest
 *      browsing) stays reachable — logout lands on the Profile signed-out state,
 *      not the login wall.
 *   4. `queryClient.clear()` drops every cached query (currentUser, cart,
 *      orders, home, stores, …) so a later sign-in never sees a prior user.
 *   5. Every in-memory flow store is reset (auth flow emails, runway mute).
 * Non-sensitive preferences (autoplay) are intentionally left untouched.
 */
export async function logout(queryClient: QueryClient): Promise<void> {
  await endSession();
  setGuest(true);
  queryClient.clear();
  clearPendingVerificationEmail();
  clearPendingLoginEmail();
  clearPendingResetEmail();
  clearPendingLoginBanner();
  resetSessionMuted();
}
