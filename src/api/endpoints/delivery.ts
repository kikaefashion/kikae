import { z } from 'zod';

import { requestData } from '../client';
import { id } from '../helpers';

/**
 * Delivery-chain endpoints. These return `{message, states|areas|logistics}`
 * (no `status`/`success`/`data` envelope), so each schema parses the whole
 * object and keeps only the fields the checkout flow uses.
 */

export const LogisticStateSchema = z.object({
  id,
  name: z.string(),
});
export type LogisticState = z.infer<typeof LogisticStateSchema>;

const fee = z
  .union([z.number(), z.string()])
  .transform((value) => Number(value))
  .refine((value) => Number.isFinite(value));

export const LogisticOptionSchema = z.object({
  logistic_id: id,
  logistic_name: z.string(),
  state_id: id,
  state_name: z.string(),
  area_id: id,
  area: z.string(),
  cost: fee,
  extra_pickup_increment: fee,
});
export type LogisticOption = z.infer<typeof LogisticOptionSchema>;

/** `GET /uniqueLogisticState` → `{message, states:[{id,name}]}`. */
export function fetchLogisticStates(signal?: AbortSignal): Promise<LogisticState[]> {
  return requestData({
    base: 'api',
    path: '/uniqueLogisticState',
    method: 'GET',
    signal,
    dataSchema: z.object({ states: z.array(LogisticStateSchema) }),
  }).then((body) => body.states);
}

/** `POST /uniqueLogisticStateArea` `{state_id}` → `{message, areas:[string]}`. */
export function fetchAreas(
  stateId: string | number,
  signal?: AbortSignal,
): Promise<string[]> {
  return requestData({
    base: 'api',
    path: '/uniqueLogisticStateArea',
    method: 'POST',
    body: { state_id: stateId },
    signal,
    dataSchema: z.object({ areas: z.array(z.string()) }),
  }).then((body) => body.areas);
}

/**
 * `POST /stateAreaLogistic` `{state_id, area}` → `{message, logistics:[…]}`.
 * `logistics[].area_id` is the `logistic_destinations.id` that preflight and
 * initiate expect — never the free-text area name.
 */
export function fetchLogistics(
  stateId: string | number,
  area: string,
  signal?: AbortSignal,
): Promise<LogisticOption[]> {
  return requestData({
    base: 'api',
    path: '/stateAreaLogistic',
    method: 'POST',
    body: { state_id: stateId, area },
    signal,
    dataSchema: z.object({ logistics: z.array(LogisticOptionSchema) }),
  }).then((body) => body.logistics);
}
