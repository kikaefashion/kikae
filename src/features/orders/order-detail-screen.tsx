import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { Order } from '@/api/endpoints/orders';
import { useOrder } from '@/api/queries/use-orders';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Image } from '@/components/ui/image';
import { Input } from '@/components/ui/input';
import { Price } from '@/components/ui/price';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { requireAuth } from '@/features/auth/require-auth';
import { useSessionStatus } from '@/session/session-store';
import { mediaUrl } from '@/utils/media-url';
import { normalizeOrderStatus } from '@/utils/order-status';

import { OrderStatusStepper } from './order-status-stepper';
import { useOrderActions } from './use-order-actions';

function DetailSkeleton() {
  return (
    <View className="gap-12 p-16">
      <Skeleton shape="text" lines={1} />
      <Skeleton shape="row" />
      <Skeleton shape="row" />
      <Skeleton shape="row" />
    </View>
  );
}

function TotalsRow({
  label,
  amount,
  emphasis = false,
}: {
  label: string;
  amount: number;
  emphasis?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <Text variant="callout" color={emphasis ? 'fg' : 'fg-muted'}>
        {label}
      </Text>
      <Price amount={amount} emphasis={emphasis} variant="callout" />
    </View>
  );
}

function OrderDetailContent({ order }: { order: Order }) {
  const status = normalizeOrderStatus(order.status);
  const actions = useOrderActions(order.id);
  const [settleVisible, setSettleVisible] = useState(false);
  const [returnVisible, setReturnVisible] = useState(false);
  const [reason, setReason] = useState('');

  const location = [
    order.delivery.area,
    order.delivery.city,
    order.delivery.state,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <ScrollView
        className="flex-1 bg-canvas"
        contentContainerStyle={{ padding: 16, gap: 16 }}
      >
        <OrderStatusStepper status={status} />

        <View className="gap-8 rounded-lg border border-line bg-surface p-16">
          <Text variant="subhead" color="fg" weight="medium">
            Item
          </Text>
          <View className="flex-row items-center gap-12">
            <Image
              source={mediaUrl(order.item.media_url)}
              alt={order.item.name}
              className="h-64 w-64 rounded-md"
            />
            <View className="flex-1 gap-4">
              <Text variant="callout" color="fg" numberOfLines={2}>
                {order.item.name}
              </Text>
              {order.item.size ? (
                <Text variant="caption" color="fg-muted">
                  Size: {order.item.size}
                </Text>
              ) : null}
              {order.item.color ? (
                <Text variant="caption" color="fg-muted">
                  Colour: {order.item.color}
                </Text>
              ) : null}
              <Text variant="caption" color="fg-muted">
                Qty: {order.item.units}
              </Text>
              <Price amount={order.item.unit_price} variant="callout" />
            </View>
          </View>
        </View>

        <View className="gap-8 rounded-lg border border-line bg-surface p-16">
          <Text variant="subhead" color="fg" weight="medium">
            Delivery
          </Text>
          {order.delivery.address ? (
            <Text variant="callout" color="fg">
              {order.delivery.address}
            </Text>
          ) : null}
          {location ? (
            <Text variant="callout" color="fg-muted">
              {location}
            </Text>
          ) : null}
          {order.delivery.logistic_name ? (
            <Text variant="caption" color="fg-muted">
              Courier: {order.delivery.logistic_name}
            </Text>
          ) : null}
        </View>

        <View className="gap-8 rounded-lg border border-line bg-surface p-16">
          <Text variant="subhead" color="fg" weight="medium">
            Totals
          </Text>
          <TotalsRow label="Subtotal" amount={order.item.subtotal} />
          <TotalsRow
            label="Delivery fee"
            amount={order.transaction.logistic_fee}
          />
          <TotalsRow
            label="Order total"
            amount={order.transaction.order_total}
            emphasis
          />
          <TotalsRow
            label="Amount paid"
            amount={order.transaction.amount_paid}
            emphasis
          />
        </View>

        <Text variant="footnote" color="fg-muted">
          Reference: {order.transaction.tx_ref}
        </Text>
      </ScrollView>

      {status === 'service_pending' ? (
        <View className="border-t border-line bg-surface p-16">
          <Button
            variant="primary"
            size="lg"
            onPress={() => setSettleVisible(true)}
          >
            Confirm Completed
          </Button>
        </View>
      ) : null}

      {status === 'delivered' ? (
        <View className="border-t border-line bg-surface p-16">
          <Button
            variant="secondary"
            size="lg"
            onPress={() => {
              setReason('');
              setReturnVisible(true);
            }}
          >
            Return item
          </Button>
        </View>
      ) : null}

      <Dialog
        visible={settleVisible}
        onClose={() => setSettleVisible(false)}
        label="Confirm service completed"
        title="Confirm service completed?"
        body="Has this service been delivered?"
        actions={[
          { label: 'Cancel', onPress: () => setSettleVisible(false) },
          {
            label: 'Confirm',
            loading: actions.settle.isPending,
            onPress: () => {
              actions.settle.mutate();
              setSettleVisible(false);
            },
          },
        ]}
      />

      <Dialog
        visible={returnVisible}
        onClose={() => setReturnVisible(false)}
        label="Return item"
        title="Return this item?"
        body="Tell us why you want to return this product."
        destructive
        content={
          <Input
            label="Reason"
            value={reason}
            onChangeText={setReason}
            multiline
            boxed
            placeholder="Type your reason here"
          />
        }
        actions={[
          { label: 'Cancel', onPress: () => setReturnVisible(false) },
          {
            label: 'Return',
            variant: 'danger',
            loading: actions.returnItem.isPending,
            disabled: !reason.trim(),
            onPress: () => {
              actions.returnItem.mutate(reason);
              setReturnVisible(false);
            },
          },
        ]}
      />
    </>
  );
}

function OrderDetail({ id }: { id: string }) {
  const order = useOrder(id);

  if (order.isLoading) return <DetailSkeleton />;
  if (order.isError) {
    return <ErrorState onRetry={() => void order.refetch()} />;
  }
  if (!order.data) {
    return (
      <EmptyState
        title="Order not found"
        hint="This order may have been removed."
        actionLabel="Back to orders"
        onActionPress={() => router.replace('/orders' as Href)}
      />
    );
  }
  return <OrderDetailContent order={order.data} />;
}

export function OrderDetailScreen() {
  const sessionStatus = useSessionStatus();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const orderId = id ?? '';

  if (sessionStatus === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={`Order #${orderId}`} />
        <ScreenHeader title={`Order #${orderId}`} />
        <DetailSkeleton />
      </View>
    );
  }

  if (sessionStatus !== 'signedIn') {
    const target = orderId ? `/orders/${orderId}` : '/orders';
    return <Redirect href={requireAuth(target as Href, false, target)} />;
  }

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={`Order #${orderId}`} />
      <ScreenHeader title={`Order #${orderId}`} />
      <OrderDetail id={orderId} />
    </View>
  );
}
