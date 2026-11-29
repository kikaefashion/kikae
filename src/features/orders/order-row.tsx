import { router, type Href } from 'expo-router';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import type { Order } from '@/api/endpoints/orders';
import { Image } from '@/components/ui/image';
import { Price } from '@/components/ui/price';
import { Text } from '@/components/ui/text';
import { mediaUrl } from '@/utils/media-url';
import { normalizeOrderStatus } from '@/utils/order-status';

import { OrderStatusChip } from './order-status-chip';
import { formatOrderDate } from './selectors';

/** Memoized list row: thumbnail, order #, date, status chip, name, server total. */
export const OrderRow = memo(function OrderRow({ order }: { order: Order }) {
  const status = normalizeOrderStatus(order.status);
  const detail = [
    order.item.size ? `Size ${order.item.size}` : null,
    order.item.color ? `Colour ${order.item.color}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.id}`}
      onPress={() => router.push(`/orders/${order.id}` as Href)}
      className="flex-row items-center gap-12 rounded-lg border border-line bg-surface p-12"
    >
      <Image
        source={mediaUrl(order.item.media_url)}
        alt={order.item.name}
        className="h-64 w-64 rounded-md"
      />
      <View className="flex-1 gap-4">
        <View className="flex-row items-center justify-between gap-8">
          <Text variant="subhead" color="fg" weight="medium" numberOfLines={1}>
            Order #{order.id}
          </Text>
          <Text variant="caption" color="fg-muted" numberOfLines={1}>
            {formatOrderDate(order.created_at)}
          </Text>
        </View>
        <OrderStatusChip status={status} />
        <Text variant="callout" color="fg" numberOfLines={1}>
          {order.item.name}
        </Text>
        {detail ? (
          <Text variant="caption" color="fg-muted" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
        <Price amount={order.item.subtotal} emphasis variant="callout" />
      </View>
    </Pressable>
  );
});
