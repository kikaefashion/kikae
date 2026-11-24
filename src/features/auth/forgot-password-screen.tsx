import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { z } from 'zod';

import { sendResetCode } from '@/api/endpoints/password-reset';
import { Button } from '@/components/ui/button';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';

import { setPendingResetEmail } from './verification-flow';

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email'),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordScreen() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setFocus,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: { email: '' },
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setFormError(null);
    setOffline(false);
    setTimedOut(false);

    const email = values.email.trim();
    const result = await sendResetCode(email);
    switch (result) {
      case 'success':
        setPendingResetEmail(email);
        router.replace('/reset-password' as Href);
        break;
      case 'network':
        setOffline(true);
        break;
      case 'timeout':
        setTimedOut(true);
        break;
      case 'unknown':
        setFormError('Something went wrong. Please try again.');
        break;
    }
  };

  const submit = handleSubmit(onSubmit, (invalidErrors) => {
    if (invalidErrors.email) setFocus('email');
  });

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-canvas"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 24,
          gap: 24,
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <View className="items-center gap-8">
          <Text variant="title-2" color="fg">
            Kikae
          </Text>
          <Text variant="title-1" color="fg" accessibilityRole="header">
            Forgot password
          </Text>
          <Text variant="callout" color="fg-muted" className="text-center">
            Enter your email and we&apos;ll send you a code to reset your
            password.
          </Text>
        </View>

        <View className="gap-16" style={{ width: '100%', maxWidth: 480 }}>
          {offline ? (
            <InlineBanner
              status="offline"
              label="You're offline — check your connection"
              actionLabel="Retry"
              onActionPress={() => {
                void submit();
              }}
            />
          ) : null}

          {timedOut ? (
            <InlineBanner
              status="error"
              label="The server took too long to respond. Please try again."
              actionLabel="Retry"
              onActionPress={() => {
                void submit();
              }}
            />
          ) : null}

          {formError ? (
            <Text
              variant="footnote"
              color="error"
              accessibilityLiveRegion="polite"
            >
              {formError}
            </Text>
          ) : null}

          <Input
            label="Email"
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="done"
            autoFocus={Platform.OS === 'web'}
            error={errors.email?.message}
            editable={!isSubmitting}
            onSubmitEditing={() => {
              void submit();
            }}
            {...register('email')}
            onChangeText={(text) => setValue('email', text)}
          />

          <Button
            size="lg"
            loading={isSubmitting}
            onPress={() => {
              void submit();
            }}
          >
            {isSubmitting ? 'Sending…' : 'Send code'}
          </Button>

          <Link href="/login" asChild>
            <Pressable
              accessibilityRole="link"
              className="items-center justify-center"
              style={{ minHeight: TOUCH_TARGET }}
            >
              <Text
                variant="callout"
                color="fg"
                weight="medium"
                className="underline"
              >
                Back to login
              </Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
