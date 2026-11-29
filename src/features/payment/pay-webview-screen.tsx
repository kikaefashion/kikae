import { useCallback, useEffect } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import {
  router,
  useCanGoBack,
  useLocalSearchParams,
  type Href,
} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { WebView } from 'react-native-webview';

import { queryKeys } from '@/api/query-keys';
import { DocumentTitle } from '@/components/document-title';
import { IconButton } from '@/components/ui/icon-button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Text } from '@/components/ui/text';

export function PayWebViewScreen() {
  const params = useLocalSearchParams<{
    url?: string;
    mode?: string;
    product?: string;
  }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const canGoBack = useCanGoBack();

  const url =
    typeof params.url === 'string' && params.url.length > 0 ? params.url : null;
  const isBuyNow = params.mode === 'buyNow';
  const productId =
    typeof params.product === 'string' && /^\d+$/.test(params.product)
      ? Number(params.product)
      : null;

  const close = useCallback(() => {
    // Refresh the cart (and the product in buyNow) so the screen the customer
    // returns to reflects any backend-side changes. No other network work.
    void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    // New orders are created server-side when the payment verifies, so the
    // Orders list must refresh too.
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    if (isBuyNow && productId !== null) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.product(productId),
      });
      router.replace(`/product/${productId}` as Href);
      return;
    }
    if (canGoBack) {
      router.back();
    } else {
      router.replace('/checkout' as Href);
    }
  }, [canGoBack, isBuyNow, productId, queryClient]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        close();
        return true;
      },
    );
    return () => subscription.remove();
  }, [close]);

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
        <IconButton icon="close" label="Close" onPress={close} />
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
        startInLoadingState
        className="flex-1"
      />
    </View>
  );
}
