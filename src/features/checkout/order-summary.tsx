import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PaymentQuote } from '@/api/endpoints/payment-quote';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { formatNaira } from '@/utils/format-naira';

function MoneyLine({ label, amount }: { label: string; amount: number }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text variant="callout" color="fg-muted">
        {label}
      </Text>
      <Text variant="callout" color="fg">
        {formatNaira(amount)}
      </Text>
    </View>
  );
}

function SummaryBody({
  data,
  isFetching,
  isError,
  onRetry,
}: {
  data: PaymentQuote;
  isFetching: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  return (
    <View className="gap-8">
      <MoneyLine label="Products" amount={data.product_total} />
      <MoneyLine label="Delivery" amount={data.logistic_base_fee} />
      {data.extra_pickup_fee > 0 ? (
        <MoneyLine label="Extra pickup" amount={data.extra_pickup_fee} />
      ) : null}
      {data.extra_weight_fee > 0 ? (
        <MoneyLine label="Extra weight" amount={data.extra_weight_fee} />
      ) : null}
      {data.discount > 0 ? (
        <MoneyLine label="Discount" amount={-data.discount} />
      ) : null}
      <View className="h-px bg-line" />
      <View className="flex-row items-center justify-between">
        <Text variant="subhead" color="fg">
          Total
        </Text>
        <Text variant="subhead" color="fg" weight="bold">
          {formatNaira(data.final_total)}
        </Text>
      </View>
      {data.coupon_message && data.coupon_message !== 'No coupon used' ? (
        <Text variant="footnote" color="fg-muted">
          {data.coupon_message}
        </Text>
      ) : null}
      {isError ? (
        <InlineBanner
          status="error"
          label="Couldn't refresh totals"
          actionLabel="Retry"
          onActionPress={onRetry}
        />
      ) : isFetching ? (
        <Text variant="footnote" color="fg-muted">
          Updating…
        </Text>
      ) : null}
    </View>
  );
}

export interface OrderSummaryProps {
  data?: PaymentQuote;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  onRetry: () => void;
  payReason: string;
  /**
   * True while the state/area/delivery-service chain is incomplete. Totals are
   * simply not requestable yet, so show a prompt instead of a load error.
   */
  awaitingDelivery: boolean;
  /** `card` for the desktop sticky column; `bar` for the phone bottom bar. */
  variant: 'card' | 'bar';
  collapsed?: boolean;
  onToggle?: () => void;
}

/**
 * Server-computed totals only — every figure comes verbatim from the
 * `/getPayment` response; the client never computes or adjusts a total.
 */
export function OrderSummary({
  data,
  isLoading,
  isFetching,
  isError,
  onRetry,
  payReason,
  awaitingDelivery,
  variant,
  collapsed = false,
  onToggle,
}: OrderSummaryProps) {
  const insets = useSafeAreaInsets();
  const isBar = variant === 'bar';

  const containerClass = isBar
    ? 'border-t border-line bg-surface px-16 pt-8'
    : 'rounded-lg border border-line bg-surface p-16';
  const containerStyle = isBar
    ? { paddingBottom: insets.bottom + 8 }
    : undefined;

  const total = data ? formatNaira(data.final_total) : '—';

  return (
    <View className={containerClass} style={containerStyle}>
      {isBar ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            collapsed ? 'Show order details' : 'Hide order details'
          }
          accessibilityState={{ expanded: !collapsed }}
          onPress={onToggle}
          className="flex-row items-center justify-between"
          style={{ minHeight: TOUCH_TARGET }}
        >
          <Text variant="subhead" color="fg">
            Total
          </Text>
          <View className="flex-row items-center gap-8">
            <Text variant="subhead" color="fg" weight="bold">
              {total}
            </Text>
            <Icon
              name={collapsed ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="icon-muted"
              aria-hidden
            />
          </View>
        </Pressable>
      ) : (
        <Text variant="title-3" color="fg" className="mb-12">
          Order summary
        </Text>
      )}

      {!isBar || !collapsed ? (
        isLoading ? (
          <View className="gap-8 py-8">
            <Skeleton shape="row" />
            <Skeleton shape="row" />
          </View>
        ) : data ? (
          <View className="py-8">
            <SummaryBody
              data={data}
              isFetching={isFetching}
              isError={isError}
              onRetry={onRetry}
            />
          </View>
        ) : awaitingDelivery ? (
          <View className="py-8">
            <InlineBanner
              status="info"
              label="Select your state, area and delivery service to see your order summary"
            />
          </View>
        ) : (
          <View className="py-8">
            <InlineBanner
              status="error"
              label="Couldn't load totals"
              actionLabel="Retry"
              onActionPress={onRetry}
            />
          </View>
        )
      ) : null}

      <View className="gap-8">
        <Button variant="primary" size="lg" disabled>
          Pay
        </Button>
        <Text variant="footnote" color="fg-muted" className="text-center">
          {payReason}
        </Text>
      </View>
    </View>
  );
}
