import { useRef, useState } from 'react';
import { View } from 'react-native';

import type { Address } from '@/api/endpoints/address';
import type { LogisticOption } from '@/api/endpoints/delivery';
import { Button } from '@/components/ui/button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Text } from '@/components/ui/text';
import { formatNaira } from '@/utils/format-naira';

import { buildCallbackUrl } from './callback-url';
import { fetchInitiatePayment, type InitiateSpec } from './initiate';
import { openPaystack } from './open-paystack';
import { addPendingReference } from './pending';

export type PayDisabledReason =
  'choose-address' | 'choose-area' | 'totals-unavailable' | 'free';

export const PAY_DISABLED_LABELS: Record<PayDisabledReason, string> = {
  'choose-address': 'Choose an address',
  'choose-area': 'Choose a delivery area',
  'totals-unavailable': "Couldn't load totals",
  free: "Free orders aren't available yet",
};

/** Enabled only with an address, a delivery area, fresh totals, and a positive total. */
export function resolvePayDisabled(opts: {
  hasAddress: boolean;
  hasArea: boolean;
  totalAvailable: boolean;
  finalTotal: number | null;
}): PayDisabledReason | null {
  if (!opts.hasAddress) return 'choose-address';
  if (!opts.hasArea) return 'choose-area';
  if (!opts.totalAvailable || opts.finalTotal === null)
    return 'totals-unavailable';
  if (opts.finalTotal <= 0) return 'free';
  return null;
}

export interface PayButtonProps {
  address: Address | null;
  logistic: LogisticOption | null;
  initiate: InitiateSpec;
  couponCode?: string;
  /** Server-computed final total (never a client total). */
  finalTotal: number | null;
  /** The latest preflight is loaded, not refetching, and not in error. */
  preflightFresh: boolean;
}

/**
 * Initiates payment: persists the reference BEFORE opening Paystack, then opens
 * the authorization_url. A synchronous in-flight ref + disabled button means a
 * double tap sends exactly one initiate.
 */
export function PayButton({
  address,
  logistic,
  initiate,
  couponCode,
  finalTotal,
  preflightFresh,
}: PayButtonProps) {
  const [initiating, setInitiating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const reason = resolvePayDisabled({
    hasAddress: address !== null,
    hasArea: logistic !== null,
    totalAvailable: preflightFresh,
    finalTotal,
  });

  const runInitiate = async () => {
    if (inFlightRef.current) return; // synchronous double-tap guard
    if (!address || !logistic || finalTotal === null || finalTotal <= 0) return;

    inFlightRef.current = true;
    setInitiating(true);
    setError(null);
    try {
      const result = await fetchInitiatePayment({
        mode: initiate,
        deliveryAddress: address.address,
        phoneNumber: address.phone,
        areaName: logistic.area,
        stateName: logistic.state_name,
        areaId: logistic.area_id,
        couponCode,
        callbackUrl: buildCallbackUrl(),
      });
      // Persist the reference before opening Paystack (never log it).
      await addPendingReference(result.reference);
      openPaystack(result.authorizationUrl, result.reference);
    } catch {
      setError("Couldn't start payment. Please try again.");
    } finally {
      inFlightRef.current = false;
      setInitiating(false);
    }
  };

  const label =
    finalTotal !== null && finalTotal > 0
      ? `Pay ${formatNaira(finalTotal)}`
      : 'Pay';

  return (
    <View className="gap-8">
      {error ? (
        <InlineBanner
          status="error"
          label={error}
          actionLabel="Retry"
          onActionPress={() => void runInitiate()}
        />
      ) : null}
      <Button
        variant="primary"
        size="lg"
        disabled={reason !== null || initiating}
        loading={initiating}
        onPress={() => void runInitiate()}
      >
        {label}
      </Button>
      {reason ? (
        <Text variant="footnote" color="fg-muted" className="text-center">
          {PAY_DISABLED_LABELS[reason]}
        </Text>
      ) : null}
    </View>
  );
}
