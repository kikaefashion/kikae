import type { SearchProduct } from '@/api/endpoints/search';
import type { MakeupServiceCardService } from '@/components/ui/makeup-service-card';
import type { ProductCardProduct } from '@/components/ui/product-card';
import { mediaUrl } from '@/utils/media-url';

export type SortOption = 'newest' | 'rating' | 'price_low' | 'price_high';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price_low', label: 'Price: low to high' },
  { value: 'price_high', label: 'Price: high to low' },
];

export function normalizeSort(value: string | undefined): SortOption {
  const match = SORT_OPTIONS.find((option) => option.value === value);
  return match ? match.value : 'newest';
}

function averageRating(ratings: readonly { rating: number }[]): number {
  if (ratings.length === 0) return 0;
  return (
    ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length
  );
}

/** Client-side sort — applied over the returned set, never refetches. */
export function sortProducts(
  products: readonly SearchProduct[],
  sort: SortOption,
): SearchProduct[] {
  const copy = [...products];
  switch (sort) {
    case 'price_low':
      return copy.sort((a, b) => a.price - b.price);
    case 'price_high':
      return copy.sort((a, b) => b.price - a.price);
    case 'rating':
      return copy.sort(
        (a, b) => averageRating(b.ratings) - averageRating(a.ratings),
      );
    case 'newest':
    default:
      return copy.sort((a, b) => Number(b.id) - Number(a.id));
  }
}

/** Maps a search product to the presentation shape `ProductCard` renders. */
export function toCardProduct(product: SearchProduct): ProductCardProduct {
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

/** Maps a makeup search product to the shape `MakeupServiceCard` renders. */
export function toMakeupCardService(
  product: SearchProduct,
): MakeupServiceCardService {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    imageUrl: mediaUrl(product.media[0]?.url ?? null),
  };
}

/** Client-side sub/type narrowing within the category result set. */
export function filterByDrilldown(
  products: readonly SearchProduct[],
  sub?: string,
  type?: string,
): SearchProduct[] {
  return products.filter((product) => {
    if (type && String(product.product_type_id) !== String(type)) return false;
    if (sub && String(product.product_subcategory_id) !== String(sub)) {
      return false;
    }
    return true;
  });
}
