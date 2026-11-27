import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  postRunwayComment,
  type RunwayComment,
  type RunwayVideo,
} from '@/api/endpoints/runway';
import { queryKeys } from '@/api/query-keys';

/**
 * Posts a runway comment and appends the returned comment (user included) to
 * the cached video — no refetch. Comment text is never logged.
 */
export function useRunwayComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      videoId: string | number;
      comment: string;
      parentId?: number;
    }) =>
      postRunwayComment({
        runwayId: input.videoId,
        comment: input.comment,
        parentId: input.parentId,
      }),
    onSuccess: (comment: RunwayComment, { videoId }) => {
      queryClient.setQueryData<RunwayVideo[]>(queryKeys.runway, (current) =>
        current?.map((video) =>
          Number(video.id) === Number(videoId)
            ? {
                ...video,
                comments: [...video.comments, comment],
                comments_count: video.comments_count + 1,
              }
            : video,
        ),
      );
    },
  });
}
