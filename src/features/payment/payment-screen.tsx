import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/api/query-keys';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Loading } from '@/components/ui/loading';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { APP_TITLE } from '@/config/titles';

import { removePendingReference } from './pending';
import { fetchVerifyOutcome } from './verify';

type PaymentView =
  | { kind: 'verifying' }
  | { kind: 'success' }
  | { kind: 'failed' }
  | { kind: 'cancelled' }
  | { kind: 'timeout' }
  | { kind: 'not-found' };

/** Bounded verify schedule: immediate, then 5s, then 15s — never loops forever. */
const VERIFY_DELAYS_MS = [5000, 15000];

const TITLES: Record<PaymentView['kind'], string> = {
  verifying: 'Verifying',
  success: 'Payment successful',
  failed: 'Payment failed',
  cancelled: 'Payment cancelled',
  timeout: 'Verifying',
  'not-found': 'Payment not found',
};

function scrubReferenceFromUrl(): void {
  if (Platform.OS === 'web') {
    window.history.replaceState(null, '', '/payment');
  } else {
    router.replace('/payment' as Href);
  }
}

function OutcomeLink({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        className="justify-center px-8"
        style={{ minHeight: TOUCH_TARGET }}
      >
        <Text
          variant="callout"
          color="fg"
          weight="medium"
          className="underline"
        >
          {label}
        </Text>
      </Pressable>
    </Link>
  );
}

export function PaymentScreen() {
  const params = useLocalSearchParams<{
    reference?: string;
    cancelled?: string;
  }>();
  const queryClient = useQueryClient();

  const reference =
    typeof params.reference === 'string' && params.reference.trim().length > 0
      ? params.reference
      : null;
  const cancelled = params.cancelled === '1';

  const [view, setView] = useState<PaymentView>(() =>
    reference ? { kind: 'verifying' } : { kind: 'not-found' },
  );
  const [successReference, setSuccessReference] = useState<string | null>(null);

  const terminalRef = useRef(false);
  const attemptRef = useRef(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const runAttemptRef = useRef<() => void>(() => {});

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) clearTimeout(timer);
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const finalize = useCallback(
    async (next: PaymentView, terminal: boolean) => {
      if (terminalRef.current) return;
      if (terminal) terminalRef.current = true;
      clearTimers();
      setView(next);

      if (terminal) {
        // Terminal success/failed/not-found drop the pending reference; cancelled
        // and timeout keep it for Slice C2 launch recovery.
        if (reference) await removePendingReference(reference);
        if (next.kind === 'success') {
          setSuccessReference(reference);
          void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
          scrubReferenceFromUrl();
        }
      }
    },
    [clearTimers, queryClient, reference],
  );

  const runAttempt = useCallback(async () => {
    if (!reference || terminalRef.current) return;
    const outcome = await fetchVerifyOutcome(reference);
    if (terminalRef.current) return;

    if (outcome.kind === 'success') {
      await finalize({ kind: 'success' }, true);
      return;
    }
    if (outcome.kind === 'failed') {
      // A cancelled flow that doesn't resolve stays "cancelled" (kept for C2).
      await finalize(
        cancelled ? { kind: 'cancelled' } : { kind: 'failed' },
        !cancelled,
      );
      return;
    }
    if (outcome.kind === 'not-found') {
      await finalize({ kind: 'not-found' }, true);
      return;
    }

    // pending — a cancelled flow performs exactly ONE verify (the user may have
    // paid); otherwise retry on the bounded schedule, then time out.
    if (cancelled) {
      await finalize({ kind: 'cancelled' }, false);
      return;
    }
    if (attemptRef.current >= VERIFY_DELAYS_MS.length) {
      await finalize({ kind: 'timeout' }, false);
      return;
    }
    const delay = VERIFY_DELAYS_MS[attemptRef.current];
    attemptRef.current += 1;
    timersRef.current.push(
      setTimeout(() => {
        runAttemptRef.current();
      }, delay),
    );
  }, [cancelled, finalize, reference]);

  useEffect(() => {
    runAttemptRef.current = () => {
      void runAttempt();
    };
  }, [runAttempt]);

  useEffect(() => {
    // Async verify on mount — setState fires only after the network await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void runAttempt();
  }, [runAttempt]);

  const manualRetry = useCallback(async () => {
    if (!reference) return;
    terminalRef.current = false;
    setView({ kind: 'verifying' });
    const outcome = await fetchVerifyOutcome(reference);

    if (outcome.kind === 'success') {
      await finalize({ kind: 'success' }, true);
    } else if (outcome.kind === 'failed') {
      await finalize({ kind: 'failed' }, true);
    } else if (outcome.kind === 'not-found') {
      await finalize({ kind: 'not-found' }, true);
    } else {
      setView({ kind: 'timeout' });
    }
  }, [finalize, reference]);

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={TITLES[view.kind]} />
      <ScreenHeader title={APP_TITLE} />
      <View className="flex-1 items-center justify-center gap-12 px-16 py-32">
        {view.kind === 'verifying' ? (
          <View className="items-center gap-12">
            <Loading size="lg" label="Verifying your payment" />
            <Text variant="headline" color="fg" className="text-center">
              Verifying your payment…
            </Text>
            <Text
              variant="callout"
              color="fg-muted"
              className="text-center"
              accessibilityLiveRegion="polite"
            >
              Please don&apos;t close this page
            </Text>
          </View>
        ) : null}

        {view.kind === 'success' ? (
          <View className="items-center gap-12">
            <Icon
              name="checkmark-circle"
              size={32}
              color="success"
              aria-hidden
            />
            <Text variant="headline" color="fg" className="text-center">
              Payment successful
            </Text>
            {successReference ? (
              <Text variant="footnote" color="fg-muted" className="text-center">
                Reference: {successReference}
              </Text>
            ) : null}
            <Button
              variant="primary"
              onPress={() => router.replace('/' as Href)}
            >
              Continue shopping
            </Button>
            <OutcomeLink href="/cart" label="Go to cart" />
          </View>
        ) : null}

        {view.kind === 'failed' ? (
          <View className="items-center gap-12">
            <Icon name="close-circle" size={32} color="error" aria-hidden />
            <Text variant="headline" color="fg" className="text-center">
              Payment failed
            </Text>
            <Text variant="callout" color="fg-muted" className="text-center">
              We couldn&apos;t confirm your payment. You can try again or return
              to checkout.
            </Text>
            <Button variant="primary" onPress={() => void manualRetry()}>
              Try again
            </Button>
            <OutcomeLink href="/checkout" label="Back to checkout" />
          </View>
        ) : null}

        {view.kind === 'cancelled' ? (
          <View className="items-center gap-12">
            <Icon
              name="close-circle-outline"
              size={32}
              color="icon-muted"
              aria-hidden
            />
            <Text variant="headline" color="fg" className="text-center">
              Payment cancelled
            </Text>
            <Text variant="callout" color="fg-muted" className="text-center">
              If you paid, we&apos;ll confirm it on your next visit.
            </Text>
            <OutcomeLink href="/checkout" label="Back to checkout" />
          </View>
        ) : null}

        {view.kind === 'timeout' ? (
          <View className="items-center gap-12">
            <Icon
              name="time-outline"
              size={32}
              color="icon-muted"
              aria-hidden
            />
            <Text variant="headline" color="fg" className="text-center">
              Taking longer than expected
            </Text>
            <Text variant="callout" color="fg-muted" className="text-center">
              We couldn&apos;t confirm your payment yet.
            </Text>
            <Button variant="primary" onPress={() => void manualRetry()}>
              Check again
            </Button>
          </View>
        ) : null}

        {view.kind === 'not-found' ? (
          <View className="items-center gap-12">
            <InlineBanner
              status="info"
              label="We couldn't find that payment."
            />
            <OutcomeLink href="/" label="Go home" />
          </View>
        ) : null}
      </View>
    </View>
  );
}
