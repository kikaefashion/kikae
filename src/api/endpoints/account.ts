import { z } from 'zod';

import { requestData } from '../client';
import { dateOnly, id } from '../helpers';
import { getUserId } from '../identity';

/**
 * Account endpoints (`/adminUpdateUser`, `/changePassword`,
 * `/deleteUserAccount`). These legacy routes are unauthenticated and keyed by a
 * client-supplied id, so the real signed-in id always comes from the identity
 * module — never from a screen. Privileged fields (`usertype_id`, `isAdmin`,
 * `status`, `email`, `deactivate`) are excluded by the type-level + runtime
 * allowlist below and can never be sent.
 */

/** The ONLY fields the account screen may edit. */
export const EDITABLE_PROFILE_FIELDS = [
  'fname',
  'lname',
  'phone',
  'dob',
  'profilePic',
] as const;

export type EditableProfileField = (typeof EDITABLE_PROFILE_FIELDS)[number];

/** Type-level allowlist: only editable fields exist on this type. */
export interface EditProfileInput {
  fname?: string;
  lname?: string;
  phone?: string;
  dob?: string | null;
  profilePic?: string | null;
}

/**
 * Runtime allowlist: copies only `EDITABLE_PROFILE_FIELDS` from `input` and adds
 * the signed-in `id`. Even if form state somehow holds `email`, `usertype_id`,
 * `isAdmin`, `status` or `deactivate`, they never reach the request body.
 */
export function buildEditProfileBody(
  input: unknown,
  userId: string | number | null,
): Record<string, unknown> {
  const body: Record<string, unknown> = { id: userId };
  if (typeof input !== 'object' || input === null) return body;
  const source = input as Record<string, unknown>;
  for (const field of EDITABLE_PROFILE_FIELDS) {
    if (field in source) body[field] = source[field];
  }
  return body;
}

/**
 * Response of `/adminUpdateUser` — declares only the fields the app re-reads;
 * unknown keys (including `code`, `email_verification_code`, `email`) are
 * stripped before the value reaches state.
 */
const AccountUpdateResponseSchema = z.object({
  id,
  fname: z.string().optional(),
  lname: z.string().optional(),
  phone: z.string().nullable().optional(),
  dob: dateOnly.optional(),
  profilePic: z.string().nullable().optional(),
});

/** `POST /adminUpdateUser` — sends only the changed editable fields + the real id. */
export function updateAccount(
  input: EditProfileInput,
  userId: string | number | null = getUserId(),
): Promise<z.infer<typeof AccountUpdateResponseSchema>> {
  return requestData({
    base: 'api',
    path: '/adminUpdateUser',
    method: 'POST',
    auth: true,
    body: buildEditProfileBody(input, userId),
    dataSchema: AccountUpdateResponseSchema,
  });
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
}

/** `POST /changePassword` — body exactly as the old app sent it. */
export function changePassword(
  input: ChangePasswordInput,
  userId: string | number | null = getUserId(),
): Promise<void> {
  return requestData({
    base: 'api',
    path: '/changePassword',
    method: 'POST',
    body: {
      id: userId,
      current_password: input.currentPassword,
      new_password: input.newPassword,
      new_password_confirmation: input.newPasswordConfirmation,
    },
    // `/changePassword` returns the full user (with an uncast integer `status`
    // and the private `code`/`email_verification_code`) as `data`. We discard it
    // so none of it reaches state; only the envelope `status`/`success` is
    // checked by `requestData`.
    dataSchema: z.unknown(),
  }).then(() => undefined);
}

/** `POST /deleteUserAccount` — body `{ user_id }` with the real signed-in id. */
export function deleteAccount(
  userId: string | number | null = getUserId(),
): Promise<void> {
  return requestData({
    base: 'api',
    path: '/deleteUserAccount',
    method: 'POST',
    body: { user_id: userId },
    // `/deleteUserAccount` returns `data: null`; only the envelope
    // `status`/`success` is checked by `requestData`.
    dataSchema: z.unknown(),
  }).then(() => undefined);
}
