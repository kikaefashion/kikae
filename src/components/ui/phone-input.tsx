import type { TextInputProps } from 'react-native';

import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';

export interface PhoneInputProps {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  editable?: boolean;
  onSubmitEditing?: () => void;
  returnKeyType?: TextInputProps['returnKeyType'];
  autoFocus?: boolean;
}

/** Keeps only digits and caps at 11 (allows the leading `0` local format). */
function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

/**
 * Nigerian phone field: a static `+234` country-code prefix over the shared
 * `Input`. Forgiving input (spaces/dashes stripped, leading `0` accepted); the
 * caller normalizes to the outbound `234,XXXXXXXXXX` format on submit.
 */
export function PhoneInput({
  label = 'Phone number',
  value,
  onChangeText,
  error,
  editable = true,
  onSubmitEditing,
  returnKeyType,
  autoFocus,
}: PhoneInputProps) {
  return (
    <Input
      label={label}
      value={value}
      onChangeText={(text) => onChangeText(normalizeDigits(text))}
      keyboardType="phone-pad"
      textContentType="telephoneNumber"
      autoComplete="tel"
      maxLength={11}
      placeholder="800 000 0000"
      error={error}
      editable={editable}
      onSubmitEditing={onSubmitEditing}
      returnKeyType={returnKeyType}
      autoFocus={autoFocus}
      leading={
        <Text variant="body" color="fg-muted">
          +234
        </Text>
      }
    />
  );
}
