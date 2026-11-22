import { useEffect, useState } from 'react';

import { InlineBanner } from '@/components/ui/inline-banner';

/** How long checkout warns after returning from Paystack. */
export const RECENT_PAYMENT_WINDOW_MS = 10 * 60 * 1000;

export const RECENT_PAYMENT_LABEL =
  'You recently started a payment. Check your orders before paying again.';

let lastPaymentAt: number | null = null;

/** Records the moment the customer returned from Paystack (in memory only). */
export function recordPaymentReturned(now: number = Date.now()): void {
  lastPaymentAt = now;
}

/** True while a payment return is still within the warning window. */
export function hasRecentPayment(now: number = Date.now()): boolean {
  return (
    lastPaymentAt !== null && now - lastPaymentAt < RECENT_PAYMENT_WINDOW_MS
  );
}

function remainingMs(now: number = Date.now()): number {
  if (lastPaymentAt === null) return 0;
  return Math.max(0, RECENT_PAYMENT_WINDOW_MS - (now - lastPaymentAt));
}

/** Clears the in-memory timestamp (test isolation / explicit reset). */
export function clearRecentPayment(): void {
  lastPaymentAt = null;
}

/** Informational banner shown on checkout after a recent payment return. */
export function RecentPaymentBanner() {
  const [visible, setVisible] = useState(() => hasRecentPayment());

  useEffect(() => {
    if (!visible) return;
    const remaining = remainingMs();
    if (remaining <= 0) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(false), remaining);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  return <InlineBanner status="info" label={RECENT_PAYMENT_LABEL} />;
}
