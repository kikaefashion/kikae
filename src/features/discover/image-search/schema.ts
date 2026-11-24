import { z } from 'zod';

import { bool, id, money, units } from '@/api/helpers';
import type { ProductCardProduct } from '@/components/ui/product-card';
import { mediaUrl } from '@/utils/media-url';

/**
 * `POST /products/image-search` returns `{ success, products, message }` where
 * each product has `media` + category relations but NO `shop`, `ratings` or
 * `likes` (the controller strips them via `without([...])`). This schema
 * declares only those fields, so no private data reaches state or logs.
 */

const MediaSchema = z.object({ url: z.string().nullable() });

export const ImageSearchProductSchema = z.object({
  id,
  name: z.string(),
  price: money,
  old_price: money.nullable(),
  units,
  thrift: bool.nullable(),
  media: z.array(MediaSchema).optional().default([]),
  product_subcategory_id: id.nullable().optional(),
  product_type_id: id.nullable().optional(),
});

export type ImageSearchProduct = z.infer<typeof ImageSearchProductSchema>;

export const ImageSearchResponseSchema = z.object({
  success: z.boolean(),
  products: z
    .array(ImageSearchProductSchema)
    .nullish()
    .transform((value) => value ?? []),
  message: z.string().optional(),
});

export type ImageSearchData = z.infer<typeof ImageSearchResponseSchema>;

/**
 * Maps an image-search product to the presentation shape `ProductCard` renders.
 * The endpoint returns no `shop`/`ratings`/`likes`, so the vendor and rating
 * are empty and the heart always starts as "Add to wishlist".
 */
export function toImageCardProduct(
  product: ImageSearchProduct,
): ProductCardProduct {
  return {
    id: product.id,
    name: product.name,
    storeName: '',
    price: product.price,
    oldPrice: product.old_price,
    units: product.units,
    thrift: product.thrift,
    ratings: [],
    imageUrl: mediaUrl(product.media[0]?.url ?? null),
  };
}
