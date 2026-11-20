import { Link, Redirect, useLocalSearchParams, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { Address } from '@/api/endpoints/address';
import type { CartLine } from '@/api/endpoints/cart';
import type { ProductDetail } from '@/api/endpoints/product';
import { useCart } from '@/api/queries/use-cart';
import { useCurrentUser } from '@/api/queries/use-current-user';
import { useProduct } from '@/api/queries/use-product';
import { useStates } from '@/api/queries/use-states';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Price } from '@/components/ui/price';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { TOUCH_TARGET } from '@/components/ui/constants';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth } from '@/features/auth/require-auth';
import { isAvailableLine } from '@/features/cart/selectors';
import { useSessionStatus, useUserId } from '@/session/session-store';

import { AddressForm, type AddressFormValues } from './address-form';
import { checkoutHref, parseCheckoutIntent, type ParsedIntent } from './intent';
import { formatAddressPhone, preselectDefaultAddress } from './selectors';
import { useAddressMutations } from './use-address-mutations';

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
      <Icon name="alert-circle-outline" size={32} color="icon-muted" aria-hidden />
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
          <Text variant="callout" color="fg" weight="medium" className="underline">
            Go home
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}

function RadioDot({ checked }: { checked: boolean }) {
  return (
    <View
      className={
        checked
          ? 'h-24 w-24 items-center justify-center rounded-full border border-primary'
          : 'h-24 w-24 items-center justify-center rounded-full border border-line-strong'
      }
    >
      {checked ? <View className="h-12 w-12 rounded-full bg-primary" /> : null}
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
          <Text variant="subhead" color="fg" numberOfLines={2} className="flex-1">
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

function AddressCard({
  address,
  selected,
  onSelect,
  onEdit,
  onDelete,
}: {
  address: Address;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const name = `${address.fname ?? ''} ${address.lname ?? ''}`.trim();
  const location = [address.city, address.state?.name].filter(Boolean).join(', ');

  return (
    <View className="flex-row items-start gap-8 rounded-lg border border-line bg-surface p-12">
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${name}, ${formatAddressPhone(address.phone)}, ${address.address}, ${location}`}
        onPress={onSelect}
        className="flex-1 flex-row items-start gap-12"
      >
        <RadioDot checked={selected} />
        <View className="flex-1 gap-4">
          <Text variant="subhead" color="fg">
            {name}
          </Text>
          <Text variant="callout" color="fg-muted">
            {formatAddressPhone(address.phone)}
          </Text>
          <Text variant="body" color="fg">
            {address.address}
          </Text>
          <Text variant="footnote" color="fg-muted">
            {location}
          </Text>
        </View>
      </Pressable>
      <View className="flex-row gap-4">
        <IconButton icon="create-outline" label={`Edit ${name}`} onPress={onEdit} />
        <IconButton
          icon="trash-outline"
          label={`Delete ${name}`}
          onPress={onDelete}
        />
      </View>
    </View>
  );
}


function AddressFormPanel({
  address,
  submitting,
  onSubmit,
  onCancel,
}: {
  address: Address | null;
  submitting: boolean;
  onSubmit: (values: AddressFormValues) => void;
  onCancel: () => void;
}) {
  const states = useStates();

  if (states.isLoading) return <CheckoutSkeleton />;
  if (states.isError) {
    return <ErrorState onRetry={() => void states.refetch()} />;
  }

  return (
    <AddressForm
      states={states.data ?? []}
      address={address}
      submitting={submitting}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}

function AddressSection() {
  const user = useCurrentUser();
  const { add, update, remove } = useAddressMutations();
  const [form, setForm] = useState<
    { mode: 'add' } | { mode: 'edit'; address: Address } | null
  >(null);
  const [selectedId, setSelectedId] = useState<string | number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null);

  if (user.isLoading) return <CheckoutSkeleton />;
  if (user.isError) return <ErrorState onRetry={() => void user.refetch()} />;

  const addresses = user.data?.addresses ?? [];
  const defaultId = preselectDefaultAddress(addresses)?.id ?? null;
  const effectiveSelectedId = selectedId ?? defaultId;

  const submitting = add.isPending || update.isPending || remove.isPending;

  if (form) {
    return (
      <AddressFormPanel
        address={form.mode === 'edit' ? form.address : null}
        submitting={submitting}
        onSubmit={(values) => {
          const input = {
            address: values.address,
            stateId: values.stateId,
            fname: values.fname,
            lname: values.lname,
            phone: values.phone,
            city: values.city,
            info: values.info,
            isDefault: values.isDefault,
          };
          if (form.mode === 'edit') {
            update.mutate(
              { id: form.address.id, input },
              { onSuccess: () => setForm(null) },
            );
          } else {
            add.mutate(input, { onSuccess: () => setForm(null) });
          }
        }}
        onCancel={() => setForm(null)}
      />
    );
  }

  if (addresses.length === 0) {
    return (
      <View className="gap-8">
        <Text variant="title-3" color="fg">
          Delivery address
        </Text>
        <EmptyState
          title="No addresses yet"
          hint="Add an address to continue."
          actionLabel="Add address"
          onActionPress={() => setForm({ mode: 'add' })}
        />
      </View>
    );
  }

  return (
    <View className="gap-8">
      <View className="flex-row items-center justify-between">
        <Text variant="title-3" color="fg">
          Delivery address
        </Text>
        <Button variant="text" size="sm" onPress={() => setForm({ mode: 'add' })}>
          Add
        </Button>
      </View>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Delivery address"
        className="gap-8"
      >
        {addresses.map((address) => (
          <AddressCard
            key={String(address.id)}
            address={address}
            selected={effectiveSelectedId === address.id}
            onSelect={() => setSelectedId(address.id)}
            onEdit={() => setForm({ mode: 'edit', address })}
            onDelete={() => setPendingDelete(address)}
          />
        ))}
      </View>
      <Dialog
        visible={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        label="Delete address"
        title="Delete address?"
        body="This address will be removed from your account."
        destructive
        actions={[
          { label: 'Cancel', onPress: () => setPendingDelete(null) },
          {
            label: 'Delete',
            variant: 'danger',
            loading: remove.isPending,
            onPress: () => {
              if (pendingDelete) {
                if (selectedId === pendingDelete.id) setSelectedId(null);
                remove.mutate(pendingDelete.id);
              }
              setPendingDelete(null);
            },
          },
        ]}
      />
    </View>
  );
}


function CheckoutContent({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ padding: 16, gap: 16 }}
    >
      {children}
      <View className="gap-8">
        <Button variant="primary" size="lg" disabled>
          Pay
        </Button>
        <Text variant="footnote" color="fg-muted" className="text-center">
          Payment isn&apos;t available yet
        </Text>
      </View>
    </ScrollView>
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
    <CheckoutContent>
      <CartItemsSummary lines={included} excludedCount={excludedCount} />
      <AddressSection />
    </CheckoutContent>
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
    <CheckoutContent>
      <BuyNowItemSummary product={data} />
      <AddressSection />
    </CheckoutContent>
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

