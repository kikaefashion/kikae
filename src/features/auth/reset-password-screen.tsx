import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import {
  sendResetCode,
  updatePassword,
  verifyResetCode,
} from '@/api/endpoints/password-reset';
import { Button } from '@/components/ui/button';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { IconButton } from '@/components/ui/icon-button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Input } from '@/components/ui/input';
import { OtpInput } from '@/components/ui/otp-input';
import { Text } from '@/components/ui/text';

import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from './reset-schema';
import {
  clearPendingResetEmail,
  getPendingResetEmail,
  setPendingLoginBanner,
  setPendingLoginEmail,
} from './verification-flow';

const RESEND_COOLDOWN_SECONDS = 60;
const FIELD_ORDER: (keyof ResetPasswordFormValues)[] = [
  'password',
  'confirmed',
];

export function ResetPasswordScreen() {
  const router = useRouter();
  const [email] = useState<string | null>(() => getPendingResetEmail());
  const [step, setStep] = useState<'verify' | 'new-password'>('verify');
  const [userId, setUserId] = useState<string | number | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    setFocus,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: { password: '', confirmed: '' },
  });

  useEffect(() => {
    if (!email) {
      router.replace('/login' as Href);
    }
  }, [email, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!email) {
    return null;
  }

  const verify = async () => {
    if (code.length !== 6) {
      setCodeError('Enter the 6-digit code.');
      return;
    }
    setCodeError(null);
    setOffline(false);
    setTimedOut(false);
    setVerifying(true);

    const result = await verifyResetCode(email, code);
    setVerifying(false);

    switch (result.kind) {
      case 'success':
        setUserId(result.userId);
        setStep('new-password');
        break;
      case 'wrong-code':
      case 'unknown':
        setCodeError("That code isn't right. Check and try again.");
        break;
      case 'network':
        setOffline(true);
        break;
      case 'timeout':
        setTimedOut(true);
        break;
    }
  };

  const runUpdate = async (values: ResetPasswordFormValues) => {
    if (userId == null) return;
    setFormError(null);
    setOffline(false);
    setTimedOut(false);
    setResetting(true);

    const update = await updatePassword(
      userId,
      values.password,
      values.confirmed,
    );
    setResetting(false);

    switch (update) {
      case 'success':
        clearPendingResetEmail();
        setPendingLoginEmail(email);
        setPendingLoginBanner(
          'Password updated. Log in with your new password.',
        );
        router.replace('/login' as Href);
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

  const submitUpdate = () => {
    void handleSubmit(runUpdate, (invalidErrors) => {
      const first = FIELD_ORDER.find((field) => invalidErrors[field]);
      if (first) setFocus(first);
    })();
  };

  const retry = step === 'verify' ? verify : submitUpdate;

  const resend = async () => {
    if (cooldown > 0) return;
    setResendError(null);
    setOffline(false);
    const result = await sendResetCode(email);
    if (result === 'success') {
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } else if (result === 'network') {
      setOffline(true);
    } else {
      setResendError("Couldn't resend the code. Please try again.");
    }
  };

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
            {step === 'verify' ? 'Reset password' : 'Create new password'}
          </Text>
        </View>

        <View className="gap-16" style={{ width: '100%', maxWidth: 480 }}>
          {offline ? (
            <InlineBanner
              status="offline"
              label="You're offline — check your connection"
              actionLabel="Retry"
              onActionPress={() => {
                void retry();
              }}
            />
          ) : null}

          {timedOut ? (
            <InlineBanner
              status="error"
              label="The server took too long to respond. Please try again."
              actionLabel="Retry"
              onActionPress={() => {
                void retry();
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

          {step === 'verify' ? (
            <>
              <Text variant="callout" color="fg-muted" className="text-center">
                Enter the 6-digit code we sent to {email}
              </Text>

              <OtpInput
                value={code}
                onChange={setCode}
                error={codeError ?? undefined}
              />

              <View className="flex-row items-center justify-center gap-4">
                <Text variant="callout" color="fg-muted">
                  Didn&apos;t receive the code?
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: cooldown > 0 }}
                  disabled={cooldown > 0}
                  onPress={() => void resend()}
                  style={{ minHeight: TOUCH_TARGET, justifyContent: 'center' }}
                >
                  <Text
                    variant="callout"
                    color={cooldown > 0 ? 'fg-disabled' : 'fg'}
                    weight="medium"
                    className="underline"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend'}
                  </Text>
                </Pressable>
              </View>

              {resendError ? (
                <Text
                  variant="footnote"
                  color="error"
                  accessibilityLiveRegion="polite"
                >
                  {resendError}
                </Text>
              ) : null}

              <Button
                size="lg"
                loading={verifying}
                onPress={() => {
                  void verify();
                }}
              >
                {verifying ? 'Verifying…' : 'Verify code'}
              </Button>
            </>
          ) : (
            <>
              <Input
                label="New password"
                autoComplete="new-password"
                textContentType="newPassword"
                secureTextEntry={!showPassword}
                returnKeyType="next"
                error={errors.password?.message}
                editable={!resetting}
                onSubmitEditing={() => setFocus('confirmed')}
                {...register('password')}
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
                returnKeyType="done"
                error={errors.confirmed?.message}
                editable={!resetting}
                onSubmitEditing={() => {
                  void submitUpdate();
                }}
                {...register('confirmed')}
                onChangeText={(text) => setValue('confirmed', text)}
                trailing={
                  <IconButton
                    icon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    label={showConfirm ? 'Hide password' : 'Show password'}
                    onPress={() => setShowConfirm((value) => !value)}
                  />
                }
              />

              <Button
                size="lg"
                loading={resetting}
                onPress={() => {
                  void submitUpdate();
                }}
              >
                {resetting ? 'Resetting…' : 'Reset password'}
              </Button>
            </>
          )}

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
