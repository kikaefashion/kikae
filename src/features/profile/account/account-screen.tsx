import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCurrentUser } from '@/api/queries/use-current-user';
import { DocumentTitle } from '@/components/document-title';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { PAGE_TITLES } from '@/config/titles';
import { requireAuth } from '@/features/auth/require-auth';
import { useSessionStatus } from '@/session/session-store';
import { mediaUrl } from '@/utils/media-url';

import {
  accountSchema,
  changePasswordSchema,
  type AccountFormValues,
  type ChangePasswordFormValues,
} from '../account-schema';
import {
  deleteTempFile,
  pickImage,
  prepareProfilePhoto,
  uploadProfilePhoto,
  type PickSource,
  type PreparedImage,
} from '../photo';
import { changedProfileFields, displayPhone } from '../selectors';
import { useAccountMutations } from '../use-account-mutations';

function AccountHeader({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center gap-8 px-16 py-8"
      style={{ paddingTop: insets.top + 8 }}
    >
      <IconButton icon="arrow-back" label="Back" onPress={onBack} />
      <Text variant="title-3" color="fg" numberOfLines={1} className="flex-1">
        Account
      </Text>
    </View>
  );
}

export function AccountScreen() {
  const status = useSessionStatus();
  const user = useCurrentUser({ enabled: status === 'signedIn' });
  const { update, change } = useAccountMutations();

  const [photoDialog, setPhotoDialog] = useState(false);
  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const account = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    mode: 'onSubmit',
    values: {
      fname: user.data?.fname ?? '',
      lname: user.data?.lname ?? '',
      phone: displayPhone(user.data?.phone),
      dob: user.data?.dob ?? '',
    },
  });

  const password = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onSubmit',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.account} />
        <AccountHeader onBack={() => router.back()} />
        <View className="gap-12 p-16">
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </View>
      </View>
    );
  }

  if (status !== 'signedIn') {
    return (
      <Redirect href={requireAuth('/account' as Href, false, '/account')} />
    );
  }

  if (user.isLoading) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.account} />
        <AccountHeader onBack={() => router.back()} />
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
        <DocumentTitle title={PAGE_TITLES.account} />
        <AccountHeader onBack={() => router.back()} />
        <ErrorState onRetry={() => void user.refetch()} />
      </View>
    );
  }

  const isDirty = account.formState.isDirty || prepared !== null;

  const handleBack = () => {
    if (isDirty) {
      setLeaveDialog(true);
      return;
    }
    router.back();
  };

  const confirmLeave = () => {
    if (prepared) deleteTempFile(prepared.uri);
    router.back();
  };

  const pickPhoto = async (source: PickSource) => {
    setPhotoDialog(false);
    const result = await pickImage(source);
    if (result.status !== 'picked') return;
    if (prepared) deleteTempFile(prepared.uri);
    const next = await prepareProfilePhoto(result.image);
    setPrepared(next);
  };

  const cancelPhoto = () => {
    if (prepared) deleteTempFile(prepared.uri);
    setPrepared(null);
  };

  const saveDetails = account.handleSubmit(async (values) => {
    const fields = changedProfileFields(user.data, values);
    if (prepared) {
      const url = await uploadProfilePhoto(prepared);
      fields.profilePic = url;
    }
    if (Object.keys(fields).length === 0) return;
    update.mutate(fields, { onSuccess: () => setPrepared(null) });
  });

  const savePassword = password.handleSubmit((values) => {
    change.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        newPasswordConfirmation: values.confirmNewPassword,
      },
      { onSuccess: () => password.reset() },
    );
  });

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.account} />
      <AccountHeader onBack={handleBack} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 24, paddingBottom: 48 }}
      >
        <View className="items-center gap-12">
          <Avatar
            size={96}
            name={`${user.data.fname} ${user.data.lname}`}
            imageUrl={
              prepared ? prepared.uri : (mediaUrl(user.data.profilePic) ?? undefined)
            }
          />
          {prepared ? (
            <Button
              variant="secondary"
              size="sm"
              onPress={cancelPhoto}
              disabled={update.isPending}
            >
              Cancel
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon="image-outline"
              onPress={() => setPhotoDialog(true)}
            >
              Change photo
            </Button>
          )}
        </View>

        <View className="gap-16">
          <Text variant="title-3" color="fg" accessibilityRole="header">
            Account details
          </Text>

          <Controller
            control={account.control}
            name="fname"
            render={({ field, fieldState }) => (
              <Input
                label="First name"
                autoComplete="given-name"
                textContentType="givenName"
                error={fieldState.error?.message}
                editable={!update.isPending}
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />

          <Controller
            control={account.control}
            name="lname"
            render={({ field, fieldState }) => (
              <Input
                label="Last name"
                autoComplete="family-name"
                textContentType="familyName"
                error={fieldState.error?.message}
                editable={!update.isPending}
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />

          <Controller
            control={account.control}
            name="phone"
            render={({ field, fieldState }) => (
              <PhoneInput
                label="Phone number"
                value={field.value}
                onChangeText={field.onChange}
                error={fieldState.error?.message}
                editable={!update.isPending}
              />
            )}
          />

          <Controller
            control={account.control}
            name="dob"
            render={({ field, fieldState }) => (
              <Input
                label="Date of birth"
                placeholder="YYYY-MM-DD"
                autoComplete="birthdate-full"
                helper="Optional — format YYYY-MM-DD"
                error={fieldState.error?.message}
                editable={!update.isPending}
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />

          <Input
            label="Email"
            value={user.data.email}
            editable={false}
            helper="Email can't be changed in the app yet."
          />

          <Button
            loading={update.isPending}
            disabled={update.isPending || !isDirty}
            onPress={() => void saveDetails()}
          >
            Save
          </Button>
        </View>

        <View className="gap-16">
          <Text variant="title-3" color="fg" accessibilityRole="header">
            Change password
          </Text>

          <Controller
            control={password.control}
            name="currentPassword"
            render={({ field, fieldState }) => (
              <Input
                label="Current password"
                autoComplete="current-password"
                textContentType="password"
                secureTextEntry
                error={fieldState.error?.message}
                editable={!change.isPending}
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />

          <Controller
            control={password.control}
            name="newPassword"
            render={({ field, fieldState }) => (
              <Input
                label="New password"
                autoComplete="new-password"
                textContentType="newPassword"
                secureTextEntry={!showNewPassword}
                error={fieldState.error?.message}
                editable={!change.isPending}
                value={field.value}
                onChangeText={field.onChange}
                trailing={
                  <IconButton
                    icon={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                    label={showNewPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowNewPassword((v) => !v)}
                  />
                }
              />
            )}
          />

          <Controller
            control={password.control}
            name="confirmNewPassword"
            render={({ field, fieldState }) => (
              <Input
                label="Confirm new password"
                autoComplete="new-password"
                textContentType="newPassword"
                secureTextEntry={!showConfirm}
                error={fieldState.error?.message}
                editable={!change.isPending}
                value={field.value}
                onChangeText={field.onChange}
                trailing={
                  <IconButton
                    icon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    label={showConfirm ? 'Hide password' : 'Show password'}
                    onPress={() => setShowConfirm((v) => !v)}
                  />
                }
              />
            )}
          />

          <Button
            variant="secondary"
            loading={change.isPending}
            disabled={change.isPending}
            onPress={() => void savePassword()}
          >
            Update password
          </Button>
        </View>
      </ScrollView>

      <Dialog
        visible={photoDialog}
        onClose={() => setPhotoDialog(false)}
        label="Change photo"
        title="Change photo"
        actions={[
          { label: 'Cancel', onPress: () => setPhotoDialog(false) },
          {
            label: 'Choose from library',
            onPress: () => void pickPhoto('library'),
          },
          { label: 'Take photo', onPress: () => void pickPhoto('camera') },
        ]}
      />

      <Dialog
        visible={leaveDialog}
        onClose={() => setLeaveDialog(false)}
        label="Discard changes"
        title="Discard changes?"
        body="You have unsaved changes. Leave without saving?"
        destructive
        actions={[
          { label: 'Keep editing', onPress: () => setLeaveDialog(false) },
          { label: 'Discard', variant: 'danger', onPress: confirmLeave },
        ]}
      />
    </View>
  );
}


