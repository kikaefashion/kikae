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

export function PayWebViewScreen() {
  const params = useLocalSearchParams<{
    url?: string;
    reference?: string;
    callbackUrl?: string;
  }>();
  const insets = useSafeAreaInsets();
  const url =
    typeof params.url === 'string' && params.url.length > 0 ? params.url : null;
  const reference =
    typeof params.reference === 'string' ? params.reference : null;
  const callbackUrl =
    typeof params.callbackUrl === 'string' && params.callbackUrl.length > 0
      ? params.callbackUrl
      : null;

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
      // Close only when navigation reaches the callback origin + path from the
      // initiate response. The backend owns verification — we never call it.
      if (callbackUrl && isCallbackNavigation(request.url, callbackUrl)) {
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
    [callbackUrl, reference],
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
        label="Leave payment"
        title="Leave payment?"
        body="You'll return to checkout and can pay again later."
        destructive
        actions={[
          { label: 'Keep paying', onPress: () => setConfirmVisible(false) },
          {
            label: 'Leave payment',
            variant: 'danger',
            onPress: cancelPayment,
          },
        ]}
      />
    </View>
  );
}
