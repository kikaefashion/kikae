import { z } from 'zod';

import { request, requestData } from '../client';
import { bool, id } from '../helpers';
import { getUserId } from '../identity';

/**
 * Address endpoints (`/getStates`, `/addUserAddress`, `/updateUserAddress`,
 * `/deleteUserAddress`). The legacy app sent these without an Authorization
 * header (the routes have no `auth:sanctum`), so the calls match that shape and
 * read the `user_id` from the identity module.
 */

/** State list item from `/getStates` — only the fields the form uses. */
export const StateSchema = z.object({
  id,
  name: z.string(),
});
export type State = z.infer<typeof StateSchema>;

/**
 * An address as returned by `/currentUser` and `/updateUserAddress`. Declares
 * only the fields the checkout screen renders; unknown keys (including the
 * response `user_id`) are stripped so they never reach the query cache.
 * `isDefault` is coerced from `true/false`, `0/1`, or `"0"/"1"`.
 */
export const AddressSchema = z.object({
  id,
  fname: z.string().nullable().optional(),
  lname: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  info: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  isDefault: bool.optional(),
  state_id: id.nullable().optional(),
  address: z.string(),
  state: StateSchema.nullable().optional(),
});
export type Address = z.infer<typeof AddressSchema>;

/** Payload shared by add and edit. */
export interface AddressInput {
  address: string;
  stateId: string | number;
  fname: string;
  lname: string;
  phone: string;
  city: string;
  info: string;
  isDefault: boolean;
}

/** `GET /getStates` → `{status, message, data: [{id, name}]}`. */
export function fetchStates(signal?: AbortSignal): Promise<State[]> {
  return requestData({
    base: 'api',
    path: '/getStates',
    method: 'GET',
    signal,
    dataSchema: z.array(StateSchema),
  });
}

/**
 * `POST /addUserAddress` — body matches the old app exactly (the phone arrives
 * here already in the legacy `234,XXXXXXXXXX` format the old app sent).
 */
export function addUserAddress(input: AddressInput): Promise<Address> {
  return requestData({
    base: 'api',
    path: '/addUserAddress',
    method: 'POST',
    body: {
      user_id: getUserId(),
      address: input.address,
      state_id: input.stateId,
      fname: input.fname,
      lname: input.lname,
      phone: input.phone,
      city: input.city,
      info: input.info,
      isDefault: input.isDefault,
    },
    dataSchema: AddressSchema,
  });
}

/** `POST /updateUserAddress` — `{id, user_id, …}` (the old edit body). */
export function updateUserAddress(
  addressId: string | number,
  input: AddressInput,
): Promise<Address> {
  return requestData({
    base: 'api',
    path: '/updateUserAddress',
    method: 'POST',
    body: {
      id: addressId,
      user_id: getUserId(),
      address: input.address,
      state_id: input.stateId,
      fname: input.fname,
      lname: input.lname,
      phone: input.phone,
      city: input.city,
      info: input.info,
      isDefault: input.isDefault,
    },
    dataSchema: AddressSchema,
  });
}

/** `POST /deleteUserAddress` — `{id}`; the response carries no address. */
export async function deleteUserAddress(id: string | number): Promise<void> {
  await request({
    base: 'api',
    path: '/deleteUserAddress',
    method: 'POST',
    body: { id },
  });
}
