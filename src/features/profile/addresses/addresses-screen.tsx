import { Redirect, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { Address } from '@/api/endpoints/address';
import { useCurrentUser } from '@/api/queries/use-current-user';
import { useStates } from '@/api/queries/use-states';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IconButton } from '@/components/ui/icon-button';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';
import {
  AddressForm,
  type AddressFormValues,
} from '@/features/checkout/address-form';
import { formatAddressPhone } from '@/features/checkout/selectors';
import { useAddressMutations } from '@/features/checkout/use-address-mutations';
import { requireAuth } from '@/features/auth/require-auth';
import { useSessionStatus } from '@/session/session-store';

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

export function AddressesScreen() {
  const status = useSessionStatus();
  const user = useCurrentUser({ enabled: status === 'signedIn' });
  const { add, update, remove } = useAddressMutations();
  const [form, setForm] = useState<
    { mode: 'add' } | { mode: 'edit'; address: Address } | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null);

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.addresses} />
        <ScreenHeader title="Addresses" />
        <View className="gap-12 p-16">
          <Skeleton shape="row" />
        </View>
      </View>
    );
  }

  if (status !== 'signedIn') {
    return (
      <Redirect href={requireAuth('/addresses' as Href, false, '/addresses')} />
    );
  }

  if (user.isLoading) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.addresses} />
        <ScreenHeader title="Addresses" />
        <View className="gap-12 p-16">
          <Skeleton shape="row" />
        </View>
      </View>
    );
  }

  if (user.isError || !user.data) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.addresses} />
        <ScreenHeader title="Addresses" />
        <ErrorState onRetry={() => void user.refetch()} />
      </View>
    );
  }

  const addresses = user.data.addresses;
  const submitting = add.isPending || update.isPending || remove.isPending;

  if (form) {
    const editing = form.mode === 'edit' ? form.address : null;
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.addresses} />
        <ScreenHeader title={editing ? 'Edit address' : 'Add address'} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <AddressFormPanel
            address={editing}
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
              if (editing) {
                update.mutate(
                  { id: editing.id, input },
                  { onSuccess: () => setForm(null) },
                );
              } else {
                add.mutate(input, { onSuccess: () => setForm(null) });
              }
            }}
            onCancel={() => setForm(null)}
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.addresses} />
      <ScreenHeader
        title="Addresses"
        right={
          <Button size="sm" onPress={() => setForm({ mode: 'add' })}>
            Add
          </Button>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {addresses.length === 0 ? (
          <EmptyState
            title="No addresses yet"
            hint="Add an address to save it for checkout."
            actionLabel="Add address"
            onActionPress={() => setForm({ mode: 'add' })}
          />
        ) : (
          addresses.map((address) => {
            const name = `${address.fname ?? ''} ${address.lname ?? ''}`.trim();
            const location = [address.city, address.state?.name]
              .filter(Boolean)
              .join(', ');
            return (
              <View
                key={String(address.id)}
                className="flex-row items-start gap-8 rounded-lg border border-line bg-surface p-12"
              >
                <View className="flex-1 gap-4">
                  <View className="flex-row items-center gap-8">
                    <Text variant="subhead" color="fg">
                      {name}
                    </Text>
                    {address.isDefault ? (
                      <Text variant="caption" color="fg-muted">
                        Default
                      </Text>
                    ) : null}
                  </View>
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
                <View className="flex-row gap-4">
                  <IconButton
                    icon="create-outline"
                    label={`Edit ${name}`}
                    onPress={() => setForm({ mode: 'edit', address })}
                  />
                  <IconButton
                    icon="trash-outline"
                    label={`Delete ${name}`}
                    onPress={() => setPendingDelete(address)}
                  />
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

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
              if (pendingDelete) remove.mutate(pendingDelete.id);
              setPendingDelete(null);
            },
          },
        ]}
      />
    </View>
  );
}
