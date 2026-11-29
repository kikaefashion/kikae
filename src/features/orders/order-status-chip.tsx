import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ORDER_STATUS_META, type OrderStatus } from '@/utils/order-status';

/** Status pill: icon + label (never color alone, never the raw backend text). */
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <View className="flex-row items-center gap-4 self-start rounded-full border border-line bg-surface px-8 py-4">
      <Icon name={meta.icon} size={16} color="icon" aria-hidden />
      <Text
        variant="caption"
        color="fg"
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
      >
        {meta.label}
      </Text>
    </View>
  );
}
