import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/api/query-keys';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Loading } from '@/components/ui/loading';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { APP_TITLE } from '@/config/titles';

import { recordPaymentReturned } from './recent-payment';

function OutcomeLink({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        className="justify-center px-8"
        style={{ minHeight: TOUCH_TARGET }}
      >
        <Text variant="callout" color="fg" weight="medium" className="underline">
          {label}
        </Text>
      </Pressable>
    </Link>
  );
}

const CONFIRMING_BODY =
  "This can take a moment. Please don't pay again. You'll find your order in your orders once it's confirmed.";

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

  useEffect(() => {
    if (!reference) return;
    // The customer just returned from Paystack — remember it in memory only so
    // checkout can warn against paying again. Never persisted, never logged.
    recordPaymentReturned();
    void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
  }, [queryClient, reference]);

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title="Confirming payment" />
      <ScreenHeader title={APP_TITLE} />
      <View className="flex-1 items-center justify-center gap-12 px-16 py-32">
        {reference === null ? (
          <View className="items-center gap-12">
            <InlineBanner status="info" label="We couldn't find that payment." />
            <OutcomeLink href="/" label="Home" />
          </View>
        ) : (
          <View className="items-center gap-12">
            {cancelled ? (
              <>
                <Text variant="headline" color="fg" className="text-center">
                  Payment cancelled
                </Text>
                <Text variant="callout" color="fg-muted" className="text-center">
                  Your payment wasn't completed. You can try again from checkout.
                </Text>
                <Button
                  variant="primary"
                  onPress={() => router.replace('/checkout' as Href)}
                >
                  Try again
                </Button>
              </>
            ) : (
              <>
                <Loading size="lg" label="Confirming your payment" />
                <Text variant="headline" color="fg" className="text-center">
                  We're confirming your payment
                </Text>
                <Text
                  variant="callout"
                  color="fg-muted"
                  className="text-center"
                  accessibilityLiveRegion="polite"
                >
                  {CONFIRMING_BODY}
                </Text>
              </>
            )}
            <OutcomeLink href="/" label="Home" />
            <OutcomeLink href={"/orders" as Href} label="Orders" />
            <OutcomeLink href={"/support" as Href} label="Contact support" />
          </View>
        )}
      </View>
    </View>
  );
}
