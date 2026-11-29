import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import type { Address, State } from '@/api/endpoints/address';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { normalizeNigerianPhone } from '@/utils/phone';

import { formatPhoneForSubmit } from './selectors';

export interface AddressFormValues {
  fname: string;
  lname: string;
  phone: string;
  address: string;
  city: string;
  stateId: string | number;
  info: string;
  isDefault: boolean;
}

const addressFormSchema = z.object({
  fname: z.string().trim().min(1, 'First name is required'),
  lname: z.string().trim().min(1, 'Last name is required'),
  phone: z
    .string()
    .trim()
    .refine((value) => normalizeNigerianPhone(value) !== null, {
      message: 'Enter a valid Nigerian phone number',
    }),
  address: z.string().trim().min(1, 'Address is required'),
  city: z.string().trim().min(1, 'City is required'),
  stateId: z
    .union([z.number(), z.string()])
    .refine((value) => value !== '', { message: 'Select a state' }),
  info: z.string().trim(),
  isDefault: z.boolean(),
});

function defaultValuesFor(address: Address | null | undefined): AddressFormValues {
  return {
    fname: address?.fname ?? '',
    lname: address?.lname ?? '',
    phone: address?.phone ?? '',
    address: address?.address ?? '',
    city: address?.city ?? '',
    stateId: address?.state_id ?? '',
    info: address?.info ?? '',
    isDefault: address?.isDefault ?? false,
  };
}

export interface AddressFormProps {
  states: State[];
  address?: Address | null;
  submitting: boolean;
  onSubmit: (values: AddressFormValues) => void;
  onCancel: () => void;
}

/** Add/edit address form (react-hook-form + zod). Validation is inline only. */
export function AddressForm({
  states,
  address,
  submitting,
  onSubmit,
  onCancel,
}: AddressFormProps) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: defaultValuesFor(address),
  });

  useEffect(() => {
    reset(defaultValuesFor(address));
  }, [address, reset]);

  const submit = handleSubmit((values) => {
    const phone = formatPhoneForSubmit(values.phone);
    if (!phone) return; // unreachable — the schema already validated the phone
    onSubmit({ ...values, phone });
  });

  return (
    <View className="gap-16">
      <Text variant="title-3" color="fg">
        {address ? 'Edit address' : 'Add address'}
      </Text>

      <Input
        label="First name"
        autoComplete="given-name"
        textContentType="givenName"
        error={errors.fname?.message}
        editable={!submitting}
        {...register('fname')}
        onChangeText={(text) => setValue('fname', text)}
      />
      <Input
        label="Last name"
        autoComplete="family-name"
        textContentType="familyName"
        error={errors.lname?.message}
        editable={!submitting}
        {...register('lname')}
        onChangeText={(text) => setValue('lname', text)}
      />
      <Input
        label="Phone number"
        autoComplete="tel"
        textContentType="telephoneNumber"
        keyboardType="phone-pad"
        error={errors.phone?.message}
        editable={!submitting}
        {...register('phone')}
        onChangeText={(text) => setValue('phone', text)}
      />
      <Input
        label="Address"
        autoComplete="street-address"
        textContentType="fullStreetAddress"
        error={errors.address?.message}
        editable={!submitting}
        {...register('address')}
        onChangeText={(text) => setValue('address', text)}
      />
      <Input
        label="City"
        textContentType="addressCity"
        error={errors.city?.message}
        editable={!submitting}
        {...register('city')}
        onChangeText={(text) => setValue('city', text)}
      />

      <Controller
        control={control}
        name="stateId"
        render={({ field }) => {
          const options: SelectOption[] = states.map((state) => ({
            value: state.id,
            label: state.name,
          }));
          return (
            <Select
              label="State"
              value={field.value === '' ? null : field.value}
              options={options}
              placeholder="Select state"
              disabled={submitting}
              error={errors.stateId?.message}
              onValueChange={field.onChange}
            />
          );
        }}
      />

      <Input
        label="Landmark (optional)"
        autoComplete="off"
        error={errors.info?.message}
        editable={!submitting}
        {...register('info')}
        onChangeText={(text) => setValue('info', text)}
      />

      <Controller
        control={control}
        name="isDefault"
        render={({ field }) => (
          <Switch
            checked={field.value}
            onValueChange={field.onChange}
            disabled={submitting}
            label="Set as default"
          />
        )}
      />

      <View className="flex-row gap-8">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={submitting}
          onPress={onCancel}
        >
          Cancel
        </Button>
        <Button
          className="flex-1"
          loading={submitting}
          disabled={submitting}
          onPress={() => {
            void submit();
          }}
        >
          {address ? 'Save address' : 'Add address'}
        </Button>
      </View>
    </View>
  );
}

