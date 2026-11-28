import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { ProductListItem } from '@/api/endpoints/products';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';

import {
  applyMakeupFilters,
  OFFER_FILTERS,
  parsePriceValue,
  resolveStateName,
  type MakeupFilters,
  type OfferFilter,
} from './filters';

export interface MakeupFilterSheetProps {
  visible: boolean;
  onClose: () => void;
  filters: MakeupFilters;
  products: readonly ProductListItem[];
  onApply: (next: MakeupFilters) => void;
  onReset: () => void;
}

/**
 * The Makeup filter sheet: price range (₦ min/max), a service-type chip row,
 * and state/area chip rows derived from the loaded services. A live service
 * count updates from the draft (client-side only — no request).
 */
export function MakeupFilterSheet({
  visible,
  onClose,
  filters,
  products,
  onApply,
  onReset,
}: MakeupFilterSheetProps) {
  const [minPrice, setMinPrice] = useState(
    filters.minPrice !== undefined ? String(filters.minPrice) : '',
  );
  const [maxPrice, setMaxPrice] = useState(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : '',
  );
  const [state, setState] = useState<string | undefined>(filters.state);
  const [area, setArea] = useState<string | undefined>(filters.area);
  const [offer, setOffer] = useState<OfferFilter | undefined>(filters.offer);

  const states = useMemo(() => {
    const values = new Set<string>();
    for (const product of products) {
      const name = resolveStateName(product);
      if (name) values.add(name);
    }
    return [...values].sort();
  }, [products]);

  const areas = useMemo(() => {
    const values = new Set<string>();
    for (const product of products) {
      for (const coverage of product.coverages) values.add(coverage.area);
    }
    return [...values].sort();
  }, [products]);

  const draft: MakeupFilters = useMemo(
    () => ({
      state,
      area,
      offer,
      minPrice: parsePriceValue(minPrice),
      maxPrice: parsePriceValue(maxPrice),
    }),
    [state, area, offer, minPrice, maxPrice],
  );

  const liveCount = useMemo(
    () => applyMakeupFilters(products, draft).length,
    [products, draft],
  );

  const priceError =
    draft.minPrice !== undefined &&
    draft.maxPrice !== undefined &&
    draft.minPrice > draft.maxPrice
      ? "Minimum price can't be more than maximum."
      : undefined;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      label="Filters"
      title="Filters"
      footer={
        <>
          <Button variant="secondary" onPress={onReset}>
            Reset
          </Button>
          <Button
            variant="primary"
            disabled={priceError !== undefined}
            onPress={() => onApply(draft)}
          >
            Apply
          </Button>
        </>
      }
    >
      <View className="gap-16">
        <View className="gap-8">
          <Text variant="subhead" color="fg">
            Price
          </Text>
          <View className="flex-row gap-8">
            <View className="flex-1">
              <Input
                label="Minimum"
                value={minPrice}
                onChangeText={setMinPrice}
                keyboardType="number-pad"
                inputMode="numeric"
                leading={<Text color="fg-muted">₦</Text>}
              />
            </View>
            <View className="flex-1">
              <Input
                label="Maximum"
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="number-pad"
                inputMode="numeric"
                leading={<Text color="fg-muted">₦</Text>}
              />
            </View>
          </View>
          {priceError ? (
            <Text
              variant="footnote"
              color="error"
              accessibilityLiveRegion="polite"
            >
              {priceError}
            </Text>
          ) : null}
        </View>
        <View className="gap-8">
          <Text variant="subhead" color="fg">
            Service type
          </Text>
          <View className="flex-row flex-wrap gap-8">
            {OFFER_FILTERS.map((option) => (
              <Chip
                key={option.value}
                role="filter"
                label={option.label}
                selected={offer === option.value}
                onPress={() =>
                  setOffer(offer === option.value ? undefined : option.value)
                }
              />
            ))}
          </View>
        </View>

        {states.length > 0 ? (
          <View className="gap-8">
            <Text variant="subhead" color="fg">
              State
            </Text>
            <View className="flex-row flex-wrap gap-8">
              {states.map((value) => (
                <Chip
                  key={value}
                  role="filter"
                  label={value}
                  selected={state === value}
                  onPress={() => setState(state === value ? undefined : value)}
                />
              ))}
            </View>
          </View>
        ) : null}

        {areas.length > 0 ? (
          <View className="gap-8">
            <Text variant="subhead" color="fg">
              Area
            </Text>
            <View className="flex-row flex-wrap gap-8">
              {areas.map((value) => (
                <Chip
                  key={value}
                  role="filter"
                  label={value}
                  selected={area === value}
                  onPress={() => setArea(area === value ? undefined : value)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Text
          variant="footnote"
          color="fg-muted"
          accessibilityLiveRegion="polite"
        >
          {liveCount} {liveCount === 1 ? 'service' : 'services'}
        </Text>
      </View>
    </Sheet>
  );
}
