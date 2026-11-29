import { Link, Redirect, useLocalSearchParams, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { CartLine } from '@/api/endpoints/cart';
import type { ProductDetail } from '@/api/endpoints/product';
import { useCart } from '@/api/queries/use-cart';
import { useProduct } from '@/api/queries/use-product';
import { DocumentTitle } from '@/components/document-title';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { Price } from '@/components/ui/price';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth } from '@/features/auth/require-auth';
import { isAvailableLine, checkoutIds } from '@/features/cart/selectors';
import { useSessionStatus, useUserId } from '@/session/session-store';

import { CheckoutFlow } from './checkout-flow';
import { buildBuyNowProducts, buildCartProducts } from './delivery';
import { checkoutHref, parseCheckoutIntent, type ParsedIntent } from './intent';

function CheckoutSkeleton() {
  return (
    <View className="gap-12 p-16">
      <Skeleton shape="row" />
      <Skeleton shape="row" />
      <Skeleton shape="row" />
    </View>
  );
}

function CheckoutError({ title, hint }: { title: string; hint: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-12 px-16 py-32">
      <Icon
        name="alert-circle-outline"
        size={32}
        color="icon-muted"
        aria-hidden
      />
      <Text variant="headline" color="fg" className="text-center">
        {title}
      </Text>
      <Text variant="callout" color="fg-muted" className="text-center">
        {hint}
      </Text>
      <Link href="/" asChild>
        <Pressable
          accessibilityRole="link"
          className="justify-center px-8"
          style={{ minHeight: TOUCH_TARGET }}
        >
          <Text
            variant="callout"
            color="fg"
            weight="medium"
            className="underline"
          >
            Go home
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}

function CartItemsSummary({
  lines,
  excludedCount,
}: {
  lines: CartLine[];
  excludedCount: number;
}) {
  return (
    <View className="gap-8">
      <Text variant="title-3" color="fg">
        Items
      </Text>
      {lines.map((line) => (
        <View
          key={String(line.id)}
          className="flex-row items-center gap-8 rounded-lg border border-line bg-surface p-12"
        >
          <Text
            variant="subhead"
            color="fg"
            numberOfLines={2}
            className="flex-1"
          >
            {line.product.name}
          </Text>
          <Text variant="callout" color="fg-muted">
            × {line.units}
          </Text>
          <Price amount={line.product.price * line.units} variant="callout" />
        </View>
      ))}
      {excludedCount > 0 ? (
        <Text variant="footnote" color="fg-muted">
          {excludedCount} {excludedCount === 1 ? 'item' : 'items'}{' '}
          {excludedCount === 1 ? "isn't" : "aren't"} included
        </Text>
      ) : null}
    </View>
  );
}

function BuyNowItemSummary({ product }: { product: ProductDetail }) {
  return (
    <View className="gap-8">
      <Text variant="title-3" color="fg">
        Item
      </Text>
      <View className="flex-row items-center gap-8 rounded-lg border border-line bg-surface p-12">
        <Text variant="subhead" color="fg" numberOfLines={2} className="flex-1">
          {product.name}
        </Text>
        <Text variant="callout" color="fg-muted">
          × 1
        </Text>
        <Text variant="callout" color="fg" weight="medium">
          Free
        </Text>
      </View>
    </View>
  );
}

function CartCheckout() {
  const cart = useCart();
  const userId = useUserId();

  if (userId === null || cart.isLoading) return <CheckoutSkeleton />;
  if (cart.isError) return <ErrorState onRetry={() => void cart.refetch()} />;

  const lines = cart.data?.lines ?? [];
  const included = lines.filter(isAvailableLine);
  const excludedCount = lines.length - included.length;

  if (included.length === 0) return <Redirect href="/cart" />;

  return (
    <CheckoutFlow
      items={
        <CartItemsSummary lines={included} excludedCount={excludedCount} />
      }
      buildProducts={(areaId) => buildCartProducts(included, areaId)}
      initiate={{ kind: 'cart', cartIds: checkoutIds(included) }}
    />
  );
}

function BuyNowCheckout({
  intent,
}: {
  intent: Extract<ParsedIntent, { kind: 'buyNow' }>;
}) {
  const product = useProduct(intent.productId);

  if (product.isLoading) return <CheckoutSkeleton />;
  if (product.isError) {
    return <ErrorState onRetry={() => void product.refetch()} />;
  }

  const data = product.data;
  if (!data) {
    return (
      <CheckoutError
        title="Product unavailable"
        hint="This product can't be found."
      />
    );
  }
  if (data.isMakeup || data.price !== 0) {
    return (
      <CheckoutError
        title="Checkout unavailable"
        hint="This item can't be checked out."
      />
    );
  }

  return (
    <CheckoutFlow
      items={<BuyNowItemSummary product={data} />}
      buildProducts={(areaId) => buildBuyNowProducts(data, areaId)}
      initiate={{ kind: 'buyNow', productId: data.id, units: 1 }}
    />
  );
}

function SignedInCheckout({ intent }: { intent: ParsedIntent }) {
  if (intent.kind === 'invalid') {
    return (
      <CheckoutError
        title="Checkout unavailable"
        hint="This checkout link isn't valid."
      />
    );
  }
  if (intent.kind === 'buyNow') return <BuyNowCheckout intent={intent} />;
  return <CartCheckout />;
}

export function CheckoutScreen() {
  const status = useSessionStatus();
  const params = useLocalSearchParams();
  const intent = parseCheckoutIntent(params);

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.checkout} />
        <ScreenHeader title="Checkout" />
        <CheckoutSkeleton />
      </View>
    );
  }

  if (status !== 'signedIn') {
    const href = checkoutHref(intent);
    return <Redirect href={requireAuth('/checkout' as Href, false, href)} />;
  }

  const backHref =
    intent.kind === 'buyNow' ? `/product/${intent.productId}` : '/cart';

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.checkout} />
      <ScreenHeader title="Checkout" backHref={backHref as Href} />
      <SignedInCheckout intent={intent} />
    </View>
  );
}
