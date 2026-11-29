import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { clsx } from 'tailwind-variants';

import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export interface SelectOption {
  value: string | number;
  label: string;
  /** Optional secondary line (e.g. a delivery cost). */
  description?: string;
}

export interface SelectProps {
  /** Static label above the trigger (associated for a11y). */
  label: string;
  value: string | number | null;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  onValueChange: (value: string | number) => void;
}

/**
 * Labelled single-select dropdown (components.md §1). A keyboard-operable
 * trigger (`role="button"`, `aria-expanded`) opens a scrollable list of
 * `role="radio"` options; a Sheet is not available, so this is a simple
 * dropdown rather than a bottom sheet.
 */
export function Select({
  label,
  value,
  options,
  placeholder = 'Select',
  disabled = false,
  error,
  onValueChange,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View className="gap-8">
      <Text variant="subhead" color="fg">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        className={clsx(
          'h-48 flex-row items-center justify-between rounded-md border bg-surface px-16',
          error ? 'border-error' : 'border-line',
          focusRing,
        )}
      >
        <Text
          variant="body"
          color={selected ? 'fg' : 'fg-placeholder'}
          numberOfLines={1}
          className="flex-1"
        >
          {selected ? selected.label : placeholder}
        </Text>
        <Icon
          name={open ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="icon-muted"
          aria-hidden
        />
      </Pressable>
      {open ? (
        <View
          className="overflow-hidden rounded-md border border-line bg-surface"
          style={{ maxHeight: 240 }}
        >
          <ScrollView>
            {options.map((option) => (
              <Pressable
                key={String(option.value)}
                accessibilityRole="radio"
                accessibilityLabel={
                  option.description
                    ? `${option.label}, ${option.description}`
                    : option.label
                }
                accessibilityState={{ checked: option.value === value }}
                onPress={() => {
                  onValueChange(option.value);
                  setOpen(false);
                }}
                className="justify-center border-b border-line px-16"
                style={{ minHeight: TOUCH_TARGET }}
              >
                <Text
                  variant="body"
                  color={option.value === value ? 'fg' : 'fg-muted'}
                >
                  {option.label}
                </Text>
                {option.description ? (
                  <Text variant="caption" color="fg-muted">
                    {option.description}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
      {error ? (
        <Text
          variant="footnote"
          color="error"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
