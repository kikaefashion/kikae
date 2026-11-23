import { router, type Href } from 'expo-router';

import { setPendingVerificationEmail } from './verification-flow';

/**
 * Auth route helpers. The email carried between screens lives in memory (see
 * `verification-flow.ts`) — never in the URL, localStorage or logs.
 */
export const routes = {
  verifyEmail(email: string): void {
    setPendingVerificationEmail(email);
    router.replace('/verify-email' as Href);
  },
};
