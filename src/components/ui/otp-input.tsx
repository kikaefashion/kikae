import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { clsx } from 'tailwind-variants';

import { Text } from '@/components/ui/text';

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  label?: string;
  error?: string;
  editable?: boolean;
}

/**
 * Six single-digit cells backed by one invisible `TextInput` overlay so SMS
 * autofill (`oneTimeCode`) and pasting the full code work as a single value.
 * The overlay is the only accessible element (grouped label); the cells are
 * purely visual.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  label = 'Verification code',
  error,
  editable = true,
}: OtpInputProps) {
  const [focused, setFocused] = useState(false);
  const activeIndex = focused ? Math.min(value.length, length - 1) : -1;

  const handleChange = (text: string) => {
    onChange(text.replace(/\D/g, '').slice(0, length));
  };

  return (
    <View className="gap-8">
      <Text variant="subhead" color="fg">
        {label}
      </Text>

      <View className="relative">
        <View
          className="flex-row justify-center gap-8"
          pointerEvents="none"
          accessible={false}
        >
          {Array.from({ length }).map((_, index) => {
            const filled = Boolean(value[index]);
            const active = index === activeIndex;
            return (
              <View
                key={index}
                accessible={false}
                className={clsx(
                  'h-56 flex-1 items-center justify-center rounded-md border bg-surface',
                  error
                    ? 'border-error'
                    : filled || active
                      ? 'border-line-strong'
                      : 'border-line',
                )}
              >
                <Text variant="title-3" color="fg">
                  {value[index] ?? ''}
                </Text>
              </View>
            );
          })}
        </View>

        <TextInput
          value={value}
          onChangeText={handleChange}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={length}
          autoFocus
          caretHidden
          editable={editable}
          accessibilityLabel={label}
          accessibilityState={{ disabled: !editable }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: 0,
          }}
        />
      </View>

      {error ? (
        <Text variant="footnote" color="error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
