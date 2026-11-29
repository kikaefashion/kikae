import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

import {
  likeRunway,
  unlikeRunway,
  type RunwayVideo,
} from '@/api/endpoints/runway';
import { queryKeys } from '@/api/query-keys';
import { useToast } from '@/components/ui/toast';

import { applyLikeResult, optimisticToggleLike } from './selectors';

/**
 * Optimistic like/unlike. Calls the idempotent `/runway/like` or
 * `/runway/unlike` by the client's intended state, then applies the
 * authoritative `{ liked, total_likes }` from the response (never optimism
 * alone). One in-flight request per video; rollback + toast on failure. The
 * `['runway']` cache is never invalidated, so a stale refetch cannot overwrite
 * the optimistic state.
 */
export function useRunwayLike(userId: string | number | null) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const inFlight = useRef(new Set<string>());

  const mutation = useMutation({
    mutationFn: ({
      videoId,
      nextLiked,
    }: {
      videoId: string | number;
      nextLiked: boolean;
    }) => (nextLiked ? likeRunway(videoId) : unlikeRunway(videoId)),
    onMutate: async ({ videoId, nextLiked }) => {
      if (userId == null) return;

      await queryClient.cancelQueries({ queryKey: queryKeys.runway });
      const previous = queryClient.getQueryData<RunwayVideo[]>(queryKeys.runway);

      queryClient.setQueryData<RunwayVideo[]>(queryKeys.runway, (current) =>
        current?.map((video) =>
          Number(video.id) === Number(videoId)
            ? optimisticToggleLike(video, userId, nextLiked)
            : video,
        ),
      );

      return { previous };
    },
    onSuccess: (result, { videoId }) => {
      if (userId == null) return;
      queryClient.setQueryData<RunwayVideo[]>(queryKeys.runway, (current) =>
        current?.map((video) =>
          Number(video.id) === Number(videoId)
            ? applyLikeResult(video, result, userId)
            : video,
        ),
      );
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.runway, context.previous);
      }
      toast.error("Couldn't update like. Try again.");
    },
    onSettled: (_data, _error, { videoId }) => {
      inFlight.current.delete(String(videoId));
    },
  });

  const toggle = useCallback(
    (video: RunwayVideo, liked: boolean) => {
      const key = String(video.id);
      if (inFlight.current.has(key)) return; // double-tap protection
      inFlight.current.add(key);
      mutation.mutate({ videoId: video.id, nextLiked: !liked });
    },
    [mutation],
  );

  const isPending = useCallback(
    (videoId: string | number) => inFlight.current.has(String(videoId)),
    [],
  );

  return { toggle, isPending };
}
