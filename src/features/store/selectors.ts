import type { Follow, StoreProduct } from '@/api/endpoints/stores';
import type { MakeupServiceCardService } from '@/components/ui/makeup-service-card';
import type { ProductCardProduct } from '@/components/ui/product-card';
import { mediaUrl } from '@/utils/media-url';
import { normalizeNigerianPhone } from '@/utils/phone';

/** Followed state is derived from `followers[]`, never stored separately. */
export function isFollowingStore(
  followers: readonly Follow[],
  userId: string | number | null,
): boolean {
  if (userId == null) return false;
  return followers.some((follow) => String(follow.user_id) === String(userId));
}

/** Maps a store product to the presentation shape `ProductCard` renders. */
export function toCardProduct(product: StoreProduct): ProductCardProduct {
  return {
    id: product.id,
    name: product.name,
    storeName: product.shop?.name ?? '',
    price: product.price,
    oldPrice: product.old_price,
    units: product.units,
    thrift: product.thrift,
    ratings: product.ratings.map((rating) => ({ rating: rating.rating })),
    imageUrl: mediaUrl(product.media[0]?.url ?? null),
  };
}

/**
 * Formats a store phone for display. The backend stores `234,8000000000`;
 * `normalizeNigerianPhone` returns the `+234…` form, falling back to the raw
 * value when it can't be normalized.
 */
export function formatStorePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  return normalizeNigerianPhone(phone) ?? phone;
}

/**
 * A product is a makeup service when its `isMakeup` flag is truthy. The
 * backend stores `1`/`"1"`/`true` for services and `0`/`"0"`/`false`/`null`/
 * missing for regular products (the old client filtered with
 * `Number(isMakeup)`).
 */
export function isMakeupService(product: {
  isMakeup?: boolean | number | string | null;
}): boolean {
  const value = product.isMakeup;
  return value === true || value === 1 || value === '1';
}

export interface SplitStoreProducts {
  products: StoreProduct[];
  makeup: StoreProduct[];
}

/** Splits one product list into Products (isMakeup falsy) and Makeup (truthy). */
export function splitStoreProducts(
  products: readonly StoreProduct[],
): SplitStoreProducts {
  const standard: StoreProduct[] = [];
  const makeup: StoreProduct[] = [];
  for (const product of products) {
    (isMakeupService(product) ? makeup : standard).push(product);
  }
  return { products: standard, makeup };
}

/** Maps a store product to the shape `MakeupServiceCard` renders. */
export function toMakeupCardService(
  product: StoreProduct,
): MakeupServiceCardService {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    imageUrl: mediaUrl(product.media[0]?.url ?? null),
  };
}
