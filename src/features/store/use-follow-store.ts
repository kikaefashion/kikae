import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  followStore,
  unfollowStore,
  type Follow,
} from '@/api/endpoints/stores';
import { queryKeys } from '@/api/query-keys';
import { useToast } from '@/components/ui/toast';

/**
 * Optimistic follow/unfollow toggle. `isFollowing` decides the mutation; the
 * follower list is updated in place (add/remove the current user) and rolled
 * back on failure. The endpoint's "already following" response is idempotent
 * success, so a stale double-tap settles cleanly via `onSuccess`.
 */
export function useFollowStore(
  storeId: string | number | null,
  userId: string | number | null,
  isFollowing: boolean,
) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: () => {
      if (storeId == null || userId == null) return Promise.resolve<Follow[]>([]);
      return isFollowing ? unfollowStore(storeId) : followStore(storeId);
    },
    onMutate: async () => {
      if (storeId == null) return;

      await queryClient.cancelQueries({
        queryKey: queryKeys.storeFollowers(storeId),
      });
      const previous = queryClient.getQueryData<Follow[]>(
        queryKeys.storeFollowers(storeId),
      );

      if (previous) {
        const next = isFollowing
          ? previous.filter((f) => String(f.user_id) !== String(userId))
          : [...previous, { id: 0, store_id: storeId, user_id: userId as string | number }];
        queryClient.setQueryData(queryKeys.storeFollowers(storeId), next);
      }

      return { previous };
    },
    onSuccess: (followers) => {
      if (storeId == null) return;
      queryClient.setQueryData(queryKeys.storeFollowers(storeId), followers);
    },
    onError: (_error, _variables, context) => {
      if (storeId != null && context?.previous) {
        queryClient.setQueryData(queryKeys.storeFollowers(storeId), context.previous);
      }
      toast.error(
        isFollowing ? "Couldn't unfollow. Try again." : "Couldn't follow. Try again.",
      );
    },
  });
}
