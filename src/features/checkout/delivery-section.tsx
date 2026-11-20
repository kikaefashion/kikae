import { useState } from 'react';
import { View } from 'react-native';

import type { Address } from '@/api/endpoints/address';
import type { LogisticOption } from '@/api/endpoints/delivery';
import { useAreas } from '@/api/queries/use-areas';
import { useLogistics } from '@/api/queries/use-logistics';
import { useLogisticStates } from '@/api/queries/use-logistic-states';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Select, type SelectOption } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { formatNaira } from '@/utils/format-naira';

function idOf(value: string | number): string {
  return String(value);
}

export interface DeliverySectionProps {
  /** The selected address (for the state default). */
  selectedAddress: Address | null;
  /** Reports the chosen logistic option (its `area_id` feeds preflight). */
  onLogisticChange: (logistic: LogisticOption | null) => void;
}

/**
 * Chained delivery pickers: state → area → logistic. The state defaults from
 * the selected address' `state_id` when that state supports delivery; changing
 * a parent clears its children. Each list is fetched only once its parent is
 * chosen and is cached with a long stale time.
 */
export function DeliverySection({
  selectedAddress,
  onLogisticChange,
}: DeliverySectionProps) {
  const [stateId, setStateId] = useState<string | number | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [logistic, setLogistic] = useState<LogisticOption | null>(null);

  const statesQuery = useLogisticStates();
  const states = statesQuery.data ?? [];

  const addressStateId = selectedAddress?.state_id ?? null;
  const addressStateSupported =
    addressStateId !== null &&
    states.some((state) => idOf(state.id) === idOf(addressStateId));
  const effectiveStateId =
    stateId ?? (addressStateSupported ? addressStateId : null);

  const areasQuery = useAreas(effectiveStateId);
  const logisticsQuery = useLogistics(effectiveStateId, area);

  if (statesQuery.isLoading) {
    return (
      <View className="gap-8">
        <Text variant="title-3" color="fg">
          Delivery
        </Text>
        <Skeleton shape="row" />
      </View>
    );
  }

  if (statesQuery.isError) {
    return (
      <View className="gap-8">
        <Text variant="title-3" color="fg">
          Delivery
        </Text>
        <InlineBanner
          status="error"
          label="Couldn't load delivery states"
          actionLabel="Retry"
          onActionPress={() => void statesQuery.refetch()}
        />
      </View>
    );
  }

  const stateOptions: SelectOption[] = states.map((state) => ({
    value: state.id,
    label: state.name,
  }));

  const areaOptions: SelectOption[] = (areasQuery.data ?? []).map((item) => ({
    value: item,
    label: item,
  }));

  const logisticOptions: SelectOption[] = (logisticsQuery.data ?? []).map(
    (option) => ({
      value: option.area_id,
      label: option.logistic_name,
      description: formatNaira(option.cost),
    }),
  );

  const handleStateChange = (value: string | number) => {
    setStateId(value);
    setArea(null);
    setLogistic(null);
    onLogisticChange(null);
  };

  const handleAreaChange = (value: string | number) => {
    setArea(String(value));
    setLogistic(null);
    onLogisticChange(null);
  };

  const handleLogisticChange = (value: string | number) => {
    const option =
      (logisticsQuery.data ?? []).find(
        (entry) => idOf(entry.area_id) === idOf(value),
      ) ?? null;
    setLogistic(option);
    onLogisticChange(option);
  };

  const unsupportedMessage =
    selectedAddress &&
    addressStateId !== null &&
    !addressStateSupported
      ? `We don't deliver to ${selectedAddress.state?.name ?? 'this state'} yet`
      : null;

  return (
    <View className="gap-8">
      <Text variant="title-3" color="fg">
        Delivery
      </Text>

      <Select
        label="State"
        value={effectiveStateId}
        options={stateOptions}
        placeholder="Select state"
        onValueChange={handleStateChange}
      />

      {unsupportedMessage ? (
        <InlineBanner status="info" label={unsupportedMessage} />
      ) : null}

      {effectiveStateId !== null ? (
        areasQuery.isLoading ? (
          <Text variant="callout" color="fg-muted">
            Loading areas…
          </Text>
        ) : areasQuery.isError ? (
          <InlineBanner
            status="error"
            label="Couldn't load delivery areas"
            actionLabel="Retry"
            onActionPress={() => void areasQuery.refetch()}
          />
        ) : (
          <Select
            label="Area"
            value={area}
            options={areaOptions}
            placeholder="Select area"
            onValueChange={handleAreaChange}
          />
        )
      ) : null}

      {area !== null ? (
        logisticsQuery.isLoading ? (
          <Text variant="callout" color="fg-muted">
            Loading delivery options…
          </Text>
        ) : logisticsQuery.isError ? (
          <InlineBanner
            status="error"
            label="Couldn't load delivery options"
            actionLabel="Retry"
            onActionPress={() => void logisticsQuery.refetch()}
          />
        ) : (
          <Select
            label="Delivery service"
            value={logistic?.area_id ?? null}
            options={logisticOptions}
            placeholder="Select a delivery service"
            onValueChange={handleLogisticChange}
          />
        )
      ) : null}
    </View>
  );
}
