import { Link, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import {
  confirmVerificationCode,
  sendVerificationCode,
} from '@/api/endpoints/verification';
import { Button } from '@/components/ui/button';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { InlineBanner } from '@/components/ui/inline-banner';
import { OtpInput } from '@/components/ui/otp-input';
import { Text } from '@/components/ui/text';

import {
  clearPendingVerificationEmail,
  getPendingVerificationEmail,
  setPendingLoginEmail,
} from './verification-flow';

const RESEND_COOLDOWN_SECONDS = 60;

export function VerifyEmailScreen() {
  const router = useRouter();
  const [email] = useState<string | null>(() => getPendingVerificationEmail());
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [cooldown, setCooldown] = useState(0);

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
    setSubmitting(true);
    const result = await confirmVerificationCode(email, code);
    setSubmitting(false);

    switch (result.kind) {
      case 'success':
        clearPendingVerificationEmail();
        setPendingLoginEmail(email);
        router.replace('/login' as Href);
        break;
      case 'wrong-code':
      case 'unknown':
        setCodeError("That code isn't right. Check and try again.");
        break;
      case 'network':
        setOffline(true);
        break;
    }
  };

  const resend = async () => {
    if (cooldown > 0) return;
    setResendError(null);
    setOffline(false);
    const result = await sendVerificationCode(email);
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
            Verify your email
          </Text>
        </View>

        <View className="gap-16" style={{ width: '100%', maxWidth: 480 }}>
          {offline ? (
            <InlineBanner
              status="offline"
              label="You're offline — check your connection"
              actionLabel="Retry"
              onActionPress={() => {
                void verify();
              }}
            />
          ) : null}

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
            loading={submitting}
            onPress={() => {
              void verify();
            }}
          >
            {submitting ? 'Verifying…' : 'Verify email'}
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
