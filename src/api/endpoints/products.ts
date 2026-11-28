import { z } from 'zod';

import { requestData } from '../client';
import { bool, id, money } from '../helpers';

/**
 * `GET/POST /getProducts` (public) → `ProductController::index`. Returns only
 * `status === "approved"` products with the stock rule `isMakeup=1 OR units>0`;
 * there is **no pagination** and **no `isMakeup`/`filter` param** server-side,
 * so the Makeup tab filters to services on the client with the shared
 * `isMakeupService` helper.
 *
 * The schema declares only the fields the Makeup tab card and filters use
 * (name/price/first image; status; isMakeup; offer; coverage areas; state), so
 * the private store-owner data the backend embeds (owner email, phone, `hash`,
 * `balance`, `subscriptions`, `videos`) never reaches state, logs or tests.
 */

function list<T extends z.ZodTypeAny>(item: T): z.ZodType<z.infer<T>[]> {
  return z
    .array(item)
    .nullish()
    .transform((value) => value ?? []);
}

const StateNameSchema = z.object({ name: z.string() });

const ShopSchema = z
  .object({
    id,
    name: z.string(),
    state: StateNameSchema.nullable().optional(),
  })
  .nullable()
  .optional()
  .default(null);

export const ProductListSchema = z.object({
  id,
  name: z.string(),
  price: money,
  status: z.string(),
  isMakeup: bool.optional(),
  media: list(z.object({ url: z.string().nullable() })),
  offer: z.string().nullable().optional(),
  coverages: list(z.object({ area: z.string() })),
  state: StateNameSchema.nullable().optional(),
  shop: ShopSchema,
});

export type ProductListItem = z.infer<typeof ProductListSchema>;

export function fetchProducts(signal?: AbortSignal): Promise<ProductListItem[]> {
  return requestData({
    base: 'api',
    path: '/getProducts',
    method: 'POST',
    auth: false,
    signal,
    dataSchema: list(ProductListSchema),
  });
}
