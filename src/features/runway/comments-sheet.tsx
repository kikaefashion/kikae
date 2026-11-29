import { useCallback, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import type { RunwayComment, RunwayVideo } from '@/api/endpoints/runway';
import { useCurrentUser } from '@/api/queries/use-current-user';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { useTextColor } from '@/components/ui/colors';
import { parseIsoDate } from '@/utils/date';
import { mediaUrl } from '@/utils/media-url';

import { useRunwayComment } from './use-runway-comment';

export const COMMENT_MAX_LENGTH = 1000;

interface Draft {
  key: string;
  comment: string;
  parentId: number;
  status: 'pending' | 'failed';
}

function commentAuthor(comment: RunwayComment): string {
  return [comment.user.fname, comment.user.lname].filter(Boolean).join(' ') || 'Kikae user';
}

function relativeTime(value: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - parseIsoDate(value).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function newestFirst(comments: RunwayComment[]): RunwayComment[] {
  return [...comments].sort((a, b) => Number(b.id) - Number(a.id));
}

function oldestFirst(comments: RunwayComment[]): RunwayComment[] {
  return [...comments].sort((a, b) => Number(a.id) - Number(b.id));
}


export interface CommentsSheetProps {
  video: RunwayVideo;
  signedIn: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
}

/** Comment thread: newest-first list + composer, with pending/retry drafts. */
export function CommentsSheet({
  video,
  signedIn,
  onClose,
  onRequireAuth,
}: CommentsSheetProps) {
  const toast = useToast();
  const post = useRunwayComment();
  const currentUser = useCurrentUser({ enabled: signedIn });
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<RunwayComment | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const keyRef = useRef(0);
  const placeholderColor = useTextColor('fg-placeholder');

  const authorName =
    [currentUser.data?.fname, currentUser.data?.lname].filter(Boolean).join(' ') ||
    'You';

  const submit = useCallback(
    (comment: string, parentId: number) => {
      const key = String(++keyRef.current);
      setDrafts((current) => [
        ...current,
        { key, comment, parentId, status: 'pending' },
      ]);
      post.mutate(
        {
          videoId: video.id,
          comment,
          parentId: parentId > 0 ? parentId : undefined,
        },
        {
          onSuccess: () =>
            setDrafts((current) => current.filter((draft) => draft.key !== key)),
          onError: () => {
            setDrafts((current) =>
              current.map((draft) =>
                draft.key === key ? { ...draft, status: 'failed' } : draft,
              ),
            );
            toast.error("Couldn't post your comment. Try again.");
          },
        },
      );
    },
    [post, video.id, toast],
  );

  const send = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > COMMENT_MAX_LENGTH || !signedIn) return;
    const parentId = replyTo ? Number(replyTo.id) : 0;
    setText('');
    setReplyTo(null);
    submit(trimmed, parentId);
  }, [text, signedIn, replyTo, submit]);

  const comments = newestFirst(video.comments);
  const topLevel = comments.filter((comment) => Number(comment.parent_id) === 0);

  const footer = (
    <View className="flex-1 gap-8">
      {replyTo ? (
        <View className="flex-row items-center justify-between">
          <Text variant="footnote" color="fg-muted" numberOfLines={1} className="flex-1">
            Replying to {commentAuthor(replyTo)}
          </Text>
          <IconButton
            icon="close"
            label="Cancel reply"
            size={20}
            onPress={() => setReplyTo(null)}
          />
        </View>
      ) : null}
      {signedIn ? (
        <>
          <View className="flex-row items-end gap-8">
            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              maxLength={COMMENT_MAX_LENGTH}
              placeholder={replyTo ? 'Write a reply...' : 'Add a comment...'}
              placeholderTextColor={placeholderColor}
              accessibilityLabel={replyTo ? 'Reply text' : 'Comment text'}
              className="max-h-96 min-h-44 flex-1 rounded-full border border-line bg-surface px-16 py-12 text-body text-fg"
            />
            <IconButton
              icon="arrow-up"
              label={replyTo ? 'Post reply' : 'Post comment'}
              disabled={!text.trim() || post.isPending}
              onPress={send}
            />
          </View>
          {text.length >= 900 ? (
            <Text variant="caption" color="fg-muted">
              {text.length}/{COMMENT_MAX_LENGTH}
            </Text>
          ) : null}
        </>
      ) : (
        <Button variant="secondary" onPress={onRequireAuth}>
          Sign in to comment
        </Button>
      )}
    </View>
  );

  return (
    <Sheet visible onClose={onClose} label="Comments" title="Comments" footer={footer}>
      {drafts.length === 0 && comments.length === 0 ? (
        <EmptyState title="No comments yet" hint="Start the conversation." />
      ) : (
        <View className="gap-16">
          {drafts.map((draft) => (
            <DraftComment
              key={draft.key}
              comment={draft.comment}
              authorName={authorName}
              status={draft.status}
              onRetry={() => submit(draft.comment, draft.parentId)}
              onDiscard={() =>
                setDrafts((current) =>
                  current.filter((entry) => entry.key !== draft.key),
                )
              }
            />
          ))}
          {topLevel.map((comment) => (
            <CommentItem
              key={String(comment.id)}
              comment={comment}
              replies={oldestFirst(
                comments.filter(
                  (entry) => Number(entry.parent_id) === Number(comment.id),
                ),
              )}
              onReply={setReplyTo}
            />
          ))}
        </View>
      )}
    </Sheet>
  );
}

function CommentItem({
  comment,
  replies,
  onReply,
}: {
  comment: RunwayComment;
  replies: RunwayComment[];
  onReply: (comment: RunwayComment) => void;
}) {
  return (
    <View className="gap-8">
      <View className="flex-row gap-8">
        <Avatar
          size={32}
          name={commentAuthor(comment)}
          imageUrl={mediaUrl(comment.user.profilePic ?? null) ?? undefined}
        />
        <View className="flex-1 gap-4 rounded-lg bg-surface p-8">
          <View className="flex-row items-baseline justify-between gap-8">
            <Text variant="subhead" color="fg" weight="medium" numberOfLines={1} className="flex-1">
              {commentAuthor(comment)}
            </Text>
            <Text variant="caption" color="fg-muted">
              {relativeTime(comment.created_at)}
            </Text>
          </View>
          <Text variant="callout" color="fg" style={{ flexShrink: 1 }}>
            {comment.comment}
          </Text>
          <Button variant="text" size="sm" onPress={() => onReply(comment)}>
            Reply
          </Button>
        </View>
      </View>
      {replies.length > 0 ? (
        <View className="ml-40 gap-8 border-l border-line pl-16">
          {replies.map((reply) => (
            <View key={String(reply.id)} className="flex-row gap-8">
              <Avatar
                size={24}
                name={commentAuthor(reply)}
                imageUrl={mediaUrl(reply.user.profilePic ?? null) ?? undefined}
              />
              <View className="flex-1 rounded-lg bg-surface p-8">
                <Text variant="subhead" color="fg" weight="medium" numberOfLines={1}>
                  {commentAuthor(reply)}
                </Text>
                <Text variant="callout" color="fg" style={{ flexShrink: 1 }}>
                  {reply.comment}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function DraftComment({
  comment,
  authorName,
  status,
  onRetry,
  onDiscard,
}: {
  comment: string;
  authorName: string;
  status: Draft['status'];
  onRetry: () => void;
  onDiscard: () => void;
}) {
  return (
    <View className="flex-row gap-8 opacity-70">
      <Avatar size={32} name={authorName} />
      <View className="flex-1 gap-4 rounded-lg bg-surface p-8">
        <Text variant="subhead" color="fg" weight="medium">
          {authorName}
        </Text>
        <Text variant="callout" color="fg" style={{ flexShrink: 1 }}>
          {comment}
        </Text>
        <View className="flex-row items-center gap-8">
          <Text variant="caption" color="fg-muted">
            {status === 'pending' ? 'Posting…' : "Couldn't post"}
          </Text>
          {status === 'failed' ? (
            <>
              <Button variant="text" size="sm" onPress={onRetry}>
                Retry
              </Button>
              <Button variant="text" size="sm" onPress={onDiscard}>
                Discard
              </Button>
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
}


