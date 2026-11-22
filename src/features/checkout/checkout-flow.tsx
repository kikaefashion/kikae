import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { Address } from '@/api/endpoints/address';
import type { LogisticOption } from '@/api/endpoints/delivery';
import type { PaymentProductInput } from '@/api/endpoints/payment-quote';
import { useCurrentUser } from '@/api/queries/use-current-user';
import { usePaymentQuote } from '@/api/queries/use-payment-quote';
import { useStates } from '@/api/queries/use-states';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IconButton } from '@/components/ui/icon-button';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useDesktopLayout } from '@/utils/layout';

import { PayButton } from '@/features/payment/pay-button';
import { RecentPaymentBanner } from '@/features/payment/recent-payment';
import type { InitiateSpec } from '@/features/payment/initiate';

import { AddressForm, type AddressFormValues } from './address-form';
import { DeliverySection } from './delivery-section';
import { OrderSummary } from './order-summary';
import { formatAddressPhone, preselectDefaultAddress } from './selectors';
import { useAddressMutations } from './use-address-mutations';

function sameId(a: string | number, b: string | number | null): boolean {
  return b !== null && String(a) === String(b);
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
  const location = [address.city, address.state?.name]
    .filter(Boolean)
    .join(', ');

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
        <IconButton
          icon="create-outline"
          label={`Edit ${name}`}
          onPress={onEdit}
        />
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

  if (states.isLoading) return <Skeleton shape="row" />;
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

function AddressSection({
  addresses,
  selectedId,
  onSelectId,
}: {
  addresses: Address[];
  selectedId: string | number | null;
  onSelectId: (id: string | number | null) => void;
}) {
  const { add, update, remove } = useAddressMutations();
  const [form, setForm] = useState<
    { mode: 'add' } | { mode: 'edit'; address: Address } | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null);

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
        <Button
          variant="text"
          size="sm"
          onPress={() => setForm({ mode: 'add' })}
        >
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
            selected={sameId(address.id, selectedId)}
            onSelect={() => onSelectId(address.id)}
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
                if (sameId(pendingDelete.id, selectedId)) onSelectId(null);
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

function FlowSkeleton() {
  return (
    <View className="gap-12 p-16">
      <Skeleton shape="row" />
      <Skeleton shape="row" />
      <Skeleton shape="row" />
    </View>
  );
}

export interface CheckoutFlowProps {
  /** Read-only included-item summary node (cart lines or the buyNow item). */
  items: ReactNode;
  /** Builds the `/getPayment` products for a chosen delivery area. */
  buildProducts: (areaId: string | number) => PaymentProductInput[];
  /** What `/payments/initiate` sends — ids only, never totals. */
  initiate: InitiateSpec;
}

/**
 * Signed-in checkout body: address picker, delivery chain, preflight totals and
 * the disabled Pay button. Addresses live only in the in-memory query cache —
 * never in the URL.
 */
export function CheckoutFlow({
  items,
  buildProducts,
  initiate,
}: CheckoutFlowProps) {
  const user = useCurrentUser();
  const [selectedAddressId, setSelectedAddressId] = useState<
    string | number | null
  >(null);
  const [logistic, setLogistic] = useState<LogisticOption | null>(null);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const isDesktop = useDesktopLayout();

  const addresses = user.data?.addresses ?? [];
  const effectiveAddressId =
    selectedAddressId ?? preselectDefaultAddress(addresses)?.id ?? null;
  const selectedAddress =
    addresses.find((address) => sameId(address.id, effectiveAddressId)) ?? null;

  const areaId = logistic?.area_id ?? null;
  const products = areaId === null ? null : buildProducts(areaId);
  const quote = usePaymentQuote(products);

  if (user.isLoading) return <FlowSkeleton />;
  if (user.isError) return <ErrorState onRetry={() => void user.refetch()} />;

  const preflightFresh =
    quote.data !== undefined &&
    !quote.isLoading &&
    !quote.isFetching &&
    !quote.isError;

  const pay = (
    <PayButton
      address={selectedAddress}
      logistic={logistic}
      initiate={initiate}
      finalTotal={quote.data?.final_total ?? null}
      preflightFresh={preflightFresh}
    />
  );

  const summary = (
    <OrderSummary
      data={quote.data}
      isLoading={quote.isLoading}
      isFetching={quote.isFetching}
      isError={quote.isError}
      onRetry={() => void quote.refetch()}
      awaitingDelivery={areaId === null}
      variant={isDesktop ? 'card' : 'bar'}
      collapsed={!summaryExpanded}
      onToggle={() => setSummaryExpanded((value) => !value)}
      pay={pay}
    />
  );

  const flow = (
    <>
      <RecentPaymentBanner />
      {items}
      <AddressSection
        addresses={addresses}
        selectedId={effectiveAddressId}
        onSelectId={setSelectedAddressId}
      />
      <DeliverySection
        selectedAddress={selectedAddress}
        onLogisticChange={setLogistic}
      />
    </>
  );

  if (isDesktop) {
    return (
      <View className="flex-1 flex-row bg-canvas">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 24, gap: 16 }}
        >
          {flow}
        </ScrollView>
        <View className="border-l border-line p-24" style={{ width: 360 }}>
          {summary}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 16 }}
      >
        {flow}
      </ScrollView>
      {summary}
    </View>
  );
}
