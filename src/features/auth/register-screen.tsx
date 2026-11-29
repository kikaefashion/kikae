import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { register } from '@/api/endpoints/register';
import { Button } from '@/components/ui/button';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { IconButton } from '@/components/ui/icon-button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import { Text } from '@/components/ui/text';
import { normalizeNigerianPhoneForSubmit } from '@/utils/phone';

import { registerSchema, type RegisterFormValues } from './register-schema';
import { setPendingVerificationEmail } from './verification-flow';

const FIELD_ORDER: (keyof RegisterFormValues)[] = [
  'fname',
  'lname',
  'phone',
  'email',
  'password',
  'password_confirmation',
];

export function RegisterScreen() {
  const router = useRouter();

  const {
    register: registerField,
    control,
    handleSubmit,
    setFocus,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: {
      fname: '',
      lname: '',
      phone: '',
      email: '',
      password: '',
      password_confirmation: '',
      referrer_code: '',
    },
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    setOffline(false);
    setTimedOut(false);

    const phone = normalizeNigerianPhoneForSubmit(values.phone);
    if (!phone) {
      setError('phone', { message: 'Enter a valid Nigerian phone number' });
      setFocus('phone');
      return;
    }

    const result = await register({
      fname: values.fname.trim(),
      lname: values.lname.trim(),
      email: values.email.trim(),
      phone,
      password: values.password,
      password_confirmation: values.password_confirmation,
      referrer_code: values.referrer_code ?? '',
    });

    switch (result.kind) {
      case 'success':
        setPendingVerificationEmail(values.email.trim());
        router.replace('/verify-email' as Href);
        break;
      case 'email-exists':
        setError('email', { message: 'This email is already registered.' });
        setFocus('email');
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
    const first = FIELD_ORDER.find((field) => invalidErrors[field]);
    if (first) setFocus(first);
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
            Create your account
          </Text>
          <Text variant="callout" color="fg-muted">
            Ready to start shopping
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

          <View className="flex-row gap-16">
            <View className="flex-1">
              <Input
                label="First name"
                autoComplete="given-name"
                textContentType="givenName"
                returnKeyType="next"
                error={errors.fname?.message}
                editable={!isSubmitting}
                onSubmitEditing={() => setFocus('lname')}
                {...registerField('fname')}
                onChangeText={(text) => setValue('fname', text)}
              />
            </View>
            <View className="flex-1">
              <Input
                label="Last name"
                autoComplete="family-name"
                textContentType="familyName"
                returnKeyType="next"
                error={errors.lname?.message}
                editable={!isSubmitting}
                onSubmitEditing={() => setFocus('phone')}
                {...registerField('lname')}
                onChangeText={(text) => setValue('lname', text)}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <PhoneInput
                value={field.value}
                onChangeText={(text) => field.onChange(text)}
                error={errors.phone?.message}
                editable={!isSubmitting}
                onSubmitEditing={() => setFocus('email')}
              />
            )}
          />

          <Input
            label="Email"
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
            error={errors.email?.message}
            editable={!isSubmitting}
            onSubmitEditing={() => setFocus('password')}
            {...registerField('email')}
            onChangeText={(text) => setValue('email', text)}
          />

          <Input
            label="Password"
            autoComplete="new-password"
            textContentType="newPassword"
            secureTextEntry={!showPassword}
            returnKeyType="next"
            error={errors.password?.message}
            editable={!isSubmitting}
            onSubmitEditing={() => setFocus('password_confirmation')}
            {...registerField('password')}
            onChangeText={(text) => setValue('password', text)}
            trailing={
              <IconButton
                icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                label={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((value) => !value)}
              />
            }
          />

          <Input
            label="Confirm password"
            autoComplete="new-password"
            textContentType="newPassword"
            secureTextEntry={!showConfirm}
            returnKeyType="next"
            error={errors.password_confirmation?.message}
            editable={!isSubmitting}
            onSubmitEditing={() => setFocus('referrer_code')}
            {...registerField('password_confirmation')}
            onChangeText={(text) => setValue('password_confirmation', text)}
            trailing={
              <IconButton
                icon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                label={showConfirm ? 'Hide password' : 'Show password'}
                onPress={() => setShowConfirm((value) => !value)}
              />
            }
          />

          <Input
            label="Referral code (optional)"
            autoCapitalize="characters"
            returnKeyType="done"
            error={errors.referrer_code?.message}
            editable={!isSubmitting}
            onSubmitEditing={() => {
              void submit();
            }}
            {...registerField('referrer_code')}
            onChangeText={(text) => setValue('referrer_code', text)}
          />

          <Text variant="footnote" color="fg-muted">
            By creating an account you agree to the{' '}
            <Text
              variant="footnote"
              color="fg"
              weight="medium"
              className="underline"
              accessibilityRole="link"
              onPress={() => router.push('/legal/terms' as Href)}
            >
              Terms of Use
            </Text>
            ,{' '}
            <Text
              variant="footnote"
              color="fg"
              weight="medium"
              className="underline"
              accessibilityRole="link"
              onPress={() => router.push('/legal/privacy' as Href)}
            >
              Privacy Policy
            </Text>{' '}
            and Cookie Policy.
          </Text>

          <Button
            size="lg"
            loading={isSubmitting}
            onPress={() => {
              void submit();
            }}
          >
            {isSubmitting ? 'Creating account…' : 'Create account'}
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
                Login instead
              </Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
