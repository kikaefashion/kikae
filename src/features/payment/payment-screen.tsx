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

import { isConfirmedReference, markConfirmedReference } from './confirmed';
import { removePendingReference } from './pending';
import { fetchVerifyOutcome } from './verify';

type PaymentView =
  | { kind: 'verifying' }
  | { kind: 'success' }
  | { kind: 'failed' }
  | { kind: 'cancelled' }
  | { kind: 'timeout' }
  | { kind: 'already-processed' }
  | { kind: 'not-found' };

/** Bounded verify schedule: immediate, then 5s, then 15s — never loops forever. */
const VERIFY_DELAYS_MS = [5000, 15000];

const TITLES: Record<PaymentView['kind'], string> = {
  verifying: 'Verifying',
  success: 'Payment successful',
  failed: 'Payment failed',
  cancelled: 'Payment cancelled',
  timeout: 'Verifying',
  'already-processed': 'Payment already processed',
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

  const [view, setView] = useState<PaymentView>(() => {
    if (!reference) return { kind: 'not-found' };
    if (cancelled) return { kind: 'cancelled' };
    return { kind: 'verifying' };
  });
  const [shownReference, setShownReference] = useState<string | null>(null);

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

      if (!terminal) return;

      // Terminal outcomes drop the pending reference. Cancelled never reaches
      // here (it is shown without a verify and keeps the reference for C2).
      if (reference) await removePendingReference(reference);

      if (next.kind === 'success' || next.kind === 'already-processed') {
        setShownReference(reference);
        void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
        if (next.kind === 'success') scrubReferenceFromUrl();
      }
    },
    [clearTimers, queryClient, reference],
  );

  const runAttempt = useCallback(async () => {
    if (!reference || terminalRef.current) return;
    const outcome = await fetchVerifyOutcome(reference);
    if (terminalRef.current) return;

    if (outcome.kind === 'success') {
      markConfirmedReference(reference);
      await finalize({ kind: 'success' }, true);
      return;
    }
    if (outcome.kind === 'already-processed') {
      // Already-processed is success only if this session already confirmed it.
      await finalize(
        isConfirmedReference(reference)
          ? { kind: 'success' }
          : { kind: 'already-processed' },
        true,
      );
      return;
    }
    if (outcome.kind === 'failed') {
      await finalize({ kind: 'failed' }, true);
      return;
    }
    if (outcome.kind === 'not-found') {
      await finalize({ kind: 'not-found' }, true);
      return;
    }

    // pending — retry on the bounded schedule, then time out.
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
  }, [finalize, reference]);

  useEffect(() => {
    runAttemptRef.current = () => {
      void runAttempt();
    };
  }, [runAttempt]);

  useEffect(() => {
    if (!reference || cancelled) return;
    // Async verify on mount — setState fires only after the network await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void runAttempt();
  }, [cancelled, reference, runAttempt]);

  const checkAgain = useCallback(async () => {
    if (!reference) return;
    terminalRef.current = false;
    setView({ kind: 'verifying' });
    const outcome = await fetchVerifyOutcome(reference);

    if (outcome.kind === 'success') {
      markConfirmedReference(reference);
      await finalize({ kind: 'success' }, true);
    } else if (outcome.kind === 'already-processed') {
      await finalize(
        isConfirmedReference(reference)
          ? { kind: 'success' }
          : { kind: 'already-processed' },
        true,
      );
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
            {shownReference ? (
              <Text variant="footnote" color="fg-muted" className="text-center">
                Reference: {shownReference}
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
              We couldn&apos;t confirm your payment. Try again to start a new
              payment.
            </Text>
            <Button
              variant="primary"
              onPress={() => router.replace('/checkout' as Href)}
            >
              Try again
            </Button>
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
              If you were charged, we&apos;ll check automatically.
            </Text>
            <OutcomeLink href="/checkout" label="Back to checkout" />
          </View>
        ) : null}

        {view.kind === 'already-processed' ? (
          <View className="items-center gap-12">
            <Icon
              name="information-circle"
              size={32}
              color="icon"
              aria-hidden
            />
            <Text variant="headline" color="fg" className="text-center">
              Payment already processed
            </Text>
            <Text variant="callout" color="fg-muted" className="text-center">
              This payment was already processed. If you didn&apos;t see a
              confirmation, check your orders
            </Text>
            {shownReference ? (
              <Text variant="footnote" color="fg-muted" className="text-center">
                Reference: {shownReference}
              </Text>
            ) : null}
            <OutcomeLink href="/" label="Go home" />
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
            <Button variant="primary" onPress={() => void checkAgain()}>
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
