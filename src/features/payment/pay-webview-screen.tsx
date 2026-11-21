import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';

import { DocumentTitle } from '@/components/document-title';
import { Dialog } from '@/components/ui/dialog';
import { IconButton } from '@/components/ui/icon-button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Text } from '@/components/ui/text';

import { extractReferenceFromCallback, isCallbackNavigation } from './callback';
import { buildCallbackUrl } from './callback-url';

export function PayWebViewScreen() {
  const params = useLocalSearchParams<{ url?: string; reference?: string }>();
  const insets = useSafeAreaInsets();
  const url =
    typeof params.url === 'string' && params.url.length > 0 ? params.url : null;
  const reference =
    typeof params.reference === 'string' ? params.reference : null;

  const [confirmVisible, setConfirmVisible] = useState(false);

  const cancelPayment = useCallback(() => {
    setConfirmVisible(false);
    router.replace(
      reference
        ? (`/payment?reference=${encodeURIComponent(reference)}&cancelled=1` as Href)
        : ('/payment' as Href),
    );
  }, [reference]);

  const handleShouldStart = useCallback(
    (request: WebViewNavigation): boolean => {
      // The callback only triggers verify — it never proves success.
      if (isCallbackNavigation(request.url, buildCallbackUrl())) {
        const ref = extractReferenceFromCallback(request.url) ?? reference;
        router.replace(
          ref
            ? (`/payment?reference=${encodeURIComponent(ref)}` as Href)
            : ('/payment' as Href),
        );
        return false;
      }
      // https only — never load file/http or other schemes.
      return request.url.startsWith('https://');
    },
    [reference],
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setConfirmVisible((current) => {
          if (current) return false;
          return true;
        });
        return true;
      },
    );
    return () => subscription.remove();
  }, []);

  if (!url) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title="Pay" />
        <View className="flex-1 items-center justify-center gap-12 px-16">
          <InlineBanner
            status="error"
            label="Couldn't open the payment page."
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top }}>
      <DocumentTitle title="Pay" />
      <View className="flex-row items-center justify-between px-8 py-8">
        <IconButton
          icon="close"
          label="Cancel payment"
          onPress={() => setConfirmVisible(true)}
        />
        <Text
          variant="title-3"
          color="fg"
          numberOfLines={1}
          className="flex-1 text-center"
        >
          Pay
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <WebView
        source={{ uri: url }}
        javaScriptEnabled
        allowFileAccess={false}
        originWhitelist={['https://*']}
        onShouldStartLoadWithRequest={handleShouldStart}
        startInLoadingState
        className="flex-1"
      />

      <Dialog
        visible={confirmVisible}
        onClose={() => setConfirmVisible(false)}
        label="Cancel payment"
        title="Cancel payment?"
        body="Your payment hasn't been confirmed yet."
        destructive
        actions={[
          { label: 'Keep paying', onPress: () => setConfirmVisible(false) },
          {
            label: 'Cancel payment',
            variant: 'danger',
            onPress: cancelPayment,
          },
        ]}
      />
    </View>
  );
}
