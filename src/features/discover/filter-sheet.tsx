import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import type { SearchProduct } from '@/api/endpoints/search';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

import {
  applyFilters,
  parsePriceValue,
  RATING_FILTERS,
  type DiscoverFilters,
} from './filters';

export interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Committed filters (seed the draft each time the sheet opens). */
  filters: DiscoverFilters;
  products: readonly SearchProduct[];
  onApply: (next: DiscoverFilters) => void;
  onReset: () => void;
}

/**
 * The Discover filter sheet: price range (₦ min/max), a single-select rating
 * chip row, and a thrift switch. A live result count updates from the draft
 * (client-side only — no request). Apply commits to the URL; Reset clears.
 */
export function FilterSheet({
  visible,
  onClose,
  filters,
  products,
  onApply,
  onReset,
}: FilterSheetProps) {
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState<number | undefined>(
    filters.minRating,
  );
  const [thrift, setThrift] = useState(filters.thrift);

  // Re-seed the draft from the committed filters each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setMinPrice(filters.minPrice !== undefined ? String(filters.minPrice) : '');
    setMaxPrice(filters.maxPrice !== undefined ? String(filters.maxPrice) : '');
    setMinRating(filters.minRating);
    setThrift(filters.thrift);
  }, [visible, filters]);

  const draft: DiscoverFilters = useMemo(
    () => ({
      minPrice: parsePriceValue(minPrice),
      maxPrice: parsePriceValue(maxPrice),
      minRating,
      thrift,
    }),
    [minPrice, maxPrice, minRating, thrift],
  );

  const liveCount = useMemo(
    () => applyFilters(products, draft).length,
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
            Rating
          </Text>
          <View className="flex-row flex-wrap gap-8">
            {RATING_FILTERS.map((option) => (
              <Chip
                key={option.value}
                role="filter"
                label={option.label}
                selected={minRating === option.value}
                onPress={() =>
                  setMinRating(
                    minRating === option.value ? undefined : option.value,
                  )
                }
              />
            ))}
          </View>
        </View>

        <Switch checked={thrift} onValueChange={setThrift} label="Thrift only" />

        <Text
          variant="footnote"
          color="fg-muted"
          accessibilityLiveRegion="polite"
        >
          {liveCount} {liveCount === 1 ? 'result' : 'results'}
        </Text>
      </View>
    </Sheet>
  );
}
