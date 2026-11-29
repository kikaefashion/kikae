import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';

/** Debounce window for the search callback (components.md §1). */
export const SEARCH_DEBOUNCE_MS = 300;

export interface SearchBarProps {
  /** Accessible label (associated with the text field). */
  label?: string;
  /** Hide the visible label while keeping the a11y label (compact contexts). */
  hideLabel?: boolean;
  placeholder?: string;
  /** Current text value (controlled). */
  value: string;
  /** Fires immediately on every keystroke (keeps the input responsive). */
  onChangeText: (text: string) => void;
  /** Fires 300ms after typing stops (and on submit via `onSubmit`). */
  onDebouncedChange: (text: string) => void;
  /** Submit (Enter / search key) — commit the current value immediately. */
  onSubmit?: () => void;
  autoFocus?: boolean;
  className?: string;
}

/**
 * Labelled search input with a search icon and a clear button. Debounces the
 * change callback 300ms and submits on Enter (web) / the search key. The
 * wrapper is `role="search"` (components.md §1).
 */
export function SearchBar({
  label = 'Search',
  hideLabel = false,
  placeholder = 'Search products, stores…',
  value,
  onChangeText,
  onDebouncedChange,
  onSubmit,
  autoFocus = false,
  className,
}: SearchBarProps) {
  const callbackRef = useRef(onDebouncedChange);
  useEffect(() => {
    callbackRef.current = onDebouncedChange;
  }, [onDebouncedChange]);

  // Skip the initial value so mounting never fires a spurious "change".
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(
      () => callbackRef.current(value),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <View
      accessibilityRole="search"
      accessibilityLabel={hideLabel ? label : undefined}
      className={className}
    >
      <Input
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoFocus={autoFocus}
        label={hideLabel ? undefined : label}
        placeholder={placeholder}
        boxed
        leading={
          <Icon
            name="search-outline"
            size={20}
            color="icon-muted"
            aria-hidden
          />
        }
        trailing={
          value.length > 0 ? (
            <IconButton
              icon="close-circle"
              label="Clear"
              size={20}
              onPress={() => onChangeText('')}
            />
          ) : null
        }
      />
    </View>
  );
}
