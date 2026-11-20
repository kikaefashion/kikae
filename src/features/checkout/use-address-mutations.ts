import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  addUserAddress,
  deleteUserAddress,
  updateUserAddress,
  type Address,
  type AddressInput,
} from '@/api/endpoints/address';
import type { CurrentUser } from '@/api/endpoints/current-user';
import { queryKeys } from '@/api/query-keys';
import { useToast } from '@/components/ui/toast';

function settleAddress(
  queryClient: ReturnType<typeof useQueryClient>,
  address: Address,
): void {
  queryClient.setQueryData<CurrentUser>(queryKeys.currentUser, (current) => {
    if (!current) return current;
    return {
      ...current,
      addresses: current.addresses.map((entry) =>
        entry.id === address.id ? address : entry,
      ),
    };
  });
}

/**
 * Address mutations. Add/update settle the `['currentUser']` cache from the
 * response only when it carries the nested `state` (the add response omits it),
 * otherwise the cache is invalidated and re-read. Delete always invalidates.
 */
export function useAddressMutations() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const add = useMutation({
    mutationFn: (input: AddressInput) => addUserAddress(input),
    onSuccess: (address) => {
      if (address.state) {
        queryClient.setQueryData<CurrentUser>(
          queryKeys.currentUser,
          (current) =>
            current
              ? { ...current, addresses: [...current.addresses, address] }
              : current,
        );
      } else {
        void queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      }
      toast.success('Address added');
    },
    onError: () => toast.error("Couldn't add address. Try again."),
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string | number; input: AddressInput }) =>
      updateUserAddress(id, input),
    onSuccess: (address) => {
      if (address.state) {
        settleAddress(queryClient, address);
      } else {
        void queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      }
      toast.success('Address updated');
    },
    onError: () => toast.error("Couldn't update address. Try again."),
  });

  const remove = useMutation({
    mutationFn: (id: string | number) => deleteUserAddress(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      toast.success('Address deleted');
    },
    onError: () => toast.error("Couldn't delete address. Try again."),
  });

  return { add, update, remove };
}
