import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Redirect, router, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { deleteAccount } from '@/api/endpoints/account';
import { useCurrentUser } from '@/api/queries/use-current-user';
import { DocumentTitle } from '@/components/document-title';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Input } from '@/components/ui/input';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth } from '@/features/auth/require-auth';
import { logout } from '@/session/logout';
import { useSessionStatus } from '@/session/session-store';

import { setAccountDeleted } from '../account-deleted';

const REASONS = [
  'I no longer need this account.',
  'I’m concerned about my privacy.',
  'I’m dissatisfied with the platform.',
  'I found an alternative platform.',
  'My account was created by mistake.',
  'I’m having technical issues with my account.',
  'Other',
];

export function DeleteAccountScreen() {
  const status = useSessionStatus();
  const user = useCurrentUser({ enabled: status === 'signedIn' });
  const queryClient = useQueryClient();
  const [reason, setReason] = useState<string | number | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const mutation = useMutation({
    mutationFn: () => deleteAccount(),
    onSuccess: async () => {
      inFlight.current = false;
      await logout(queryClient);
      setAccountDeleted();
      router.replace('/profile' as Href);
    },
    onError: () => {
      inFlight.current = false;
      setError("Couldn't delete your account. Try again.");
    },
  });

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.deleteAccount} />
        <ScreenHeader title="Delete account" />
        <View className="gap-12 p-16">
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </View>
      </View>
    );
  }

  if (status !== 'signedIn') {
    return (
      <Redirect
        href={requireAuth('/account/delete' as Href, false, '/account/delete')}
      />
    );
  }

  if (user.isLoading) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.deleteAccount} />
        <ScreenHeader title="Delete account" />
        <View className="gap-12 p-16">
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </View>
      </View>
    );
  }

  if (user.isError || !user.data) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.deleteAccount} />
        <ScreenHeader title="Delete account" />
        <ErrorState onRetry={() => void user.refetch()} />
      </View>
    );
  }

  const storeOwner = user.data.usertype?.store_id != null;
  const typed = confirmation.trim().toUpperCase() === 'DELETE';

  const runDelete = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    mutation.mutate();
  };

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.deleteAccount} />
      <ScreenHeader title="Delete account" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Text variant="body" color="fg">
          Deleting your account permanently removes your profile, saved
          addresses and order history. This cannot be undone.
        </Text>

        {storeOwner ? (
          <InlineBanner
            status="error"
            label="You own a store. Deleting your account also deletes your store, its products, videos and orders."
          />
        ) : null}

        <Select
          label="Reason (optional)"
          placeholder="Choose a reason"
          value={reason}
          options={REASONS.map((label) => ({ value: label, label }))}
          onValueChange={setReason}
        />

        <Input
          label='Type "DELETE" to confirm'
          autoComplete="off"
          autoCapitalize="none"
          value={confirmation}
          onChangeText={setConfirmation}
          helper="Not case sensitive."
        />

        {error ? (
          <InlineBanner
            status="error"
            label={error}
            actionLabel="Retry"
            onActionPress={runDelete}
          />
        ) : null}

        <Button
          variant="danger"
          disabled={!typed || mutation.isPending}
          onPress={() => setConfirmDialog(true)}
        >
          Delete account
        </Button>
      </ScrollView>

      <Dialog
        visible={confirmDialog}
        onClose={() => setConfirmDialog(false)}
        label="Delete account"
        title="Delete account permanently?"
        body="This permanently deletes your account and cannot be undone."
        destructive
        actions={[
          { label: 'Cancel', onPress: () => setConfirmDialog(false) },
          {
            label: 'Delete',
            variant: 'danger',
            loading: mutation.isPending,
            onPress: () => {
              setConfirmDialog(false);
              runDelete();
            },
          },
        ]}
      />
    </View>
  );
}
