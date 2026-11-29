import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  ORDER_STATUS_META,
  orderFlow,
  type OrderStatus,
} from '@/utils/order-status';

/**
 * Renders the current + completed steps for a status from the single enum map
 * (components.md §6). Standard and service flows come from `orderFlow`; an
 * unknown status renders the neutral "In progress" step — never the raw text.
 */
export function OrderStatusStepper({ status }: { status: OrderStatus }) {
  if (status === 'unknown') {
    return (
      <View className="flex-row items-center gap-8">
        <Icon
          name={ORDER_STATUS_META.unknown.icon}
          size={20}
          color="fg"
          aria-hidden
        />
        <Text variant="callout" color="fg" weight="bold">
          {ORDER_STATUS_META.unknown.label}
        </Text>
      </View>
    );
  }

  const flow = orderFlow(status);
  const currentIndex = flow.indexOf(status);

  return (
    <View className="gap-12">
      {flow.map((step, index) => {
        const meta = ORDER_STATUS_META[step];
        const done = index < currentIndex;
        const current = index === currentIndex;
        const color = done || current ? 'fg' : 'fg-muted';
        return (
          <View key={step} className="flex-row items-center gap-8">
            <Icon
              name={done ? 'checkmark-circle' : meta.icon}
              size={20}
              color={color}
              aria-hidden
            />
            <Text
              variant="callout"
              color={color}
              weight={current ? 'bold' : undefined}
            >
              {meta.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
