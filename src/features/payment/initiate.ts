import { z } from 'zod';

import { requestData } from '@/api/client';

/** What `/payments/initiate` should send — ids only, never totals. */
export type InitiateSpec =
  | { kind: 'cart'; cartIds: (string | number)[] }
  | { kind: 'buyNow'; productId: string | number; units: 1 };

export interface InitiateInput {
  mode: InitiateSpec;
  /** Address street — maps to `delivery_address`. */
  deliveryAddress: string;
  /** Address phone — maps to `phone_number`. */
  phoneNumber: string | null | undefined;
  /** Delivery area name (`logistic.area`) — maps to `city` (legacy old-app field). */
  areaName: string;
  /** Delivery state name (`logistic.state_name`) — maps to `state`. */
  stateName: string | null | undefined;
  /** Logistic destination id (`logistic.area_id`). */
  areaId: string | number;
  couponCode?: string;
  callbackUrl: string;
}

export interface InitiateResult {
  authorizationUrl: string;
  reference: string;
  callbackUrl: string;
}

/** The initiate response contract — the six fields the backend returns. */
export const InitiateSchema = z.object({
  status: z.literal(true),
  authorization_url: z.string().min(1),
  reference: z.string().min(1),
  payment_id: z.number(),
  amount_expected: z.number(),
  callback_url: z.string(),
});

/**
 * Exact `/payments/initiate` body (old `initiatePayment.ts:36-50`): ids +
 * address only — never a total. `city` is the delivery area name and `state` is
 * the delivery state name, matching the old app.
 */
export function buildInitiateBody(
  input: InitiateInput,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    callback_url: input.callbackUrl,
    delivery_address: input.deliveryAddress,
    coupon_code: input.couponCode ?? '',
    area_id: input.areaId,
    phone_number: input.phoneNumber ?? '',
    city: input.areaName,
    state: input.stateName ?? '',
  };

  if (input.mode.kind === 'cart') {
    body.cart_ids = input.mode.cartIds;
  } else {
    body.products = [
      {
        product_id: input.mode.productId,
        units: input.mode.units,
        area_id: input.areaId,
      },
    ];
  }

  return body;
}

export async function fetchInitiatePayment(
  input: InitiateInput,
): Promise<InitiateResult> {
  const result = await requestData({
    base: 'api',
    path: '/payments/initiate',
    method: 'POST',
    auth: true,
    body: buildInitiateBody(input),
    dataSchema: InitiateSchema,
  });
  return {
    authorizationUrl: result.authorization_url,
    reference: result.reference,
    callbackUrl: result.callback_url,
  };
}
