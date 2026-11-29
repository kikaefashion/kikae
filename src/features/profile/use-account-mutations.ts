import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  changePassword,
  updateAccount,
  type ChangePasswordInput,
  type EditProfileInput,
} from '@/api/endpoints/account';
import { queryKeys } from '@/api/query-keys';
import { useToast } from '@/components/ui/toast';

/**
 * Account mutations. Save invalidates the `['currentUser']` cache so the header
 * and the Profile tab re-read the edited profile; change-password only toasts.
 * The delete flow lives in the delete screen (it needs the full logout).
 */
export function useAccountMutations() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const update = useMutation({
    mutationFn: (input: EditProfileInput) => updateAccount(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      toast.success('Profile updated');
    },
    onError: () => toast.error("Couldn't save changes. Try again."),
  });

  const change = useMutation({
    mutationFn: (input: ChangePasswordInput) => changePassword(input),
    onSuccess: () => toast.success('Password changed'),
    onError: () => toast.error("Couldn't change password. Try again."),
  });

  return { update, change };
}

