import type { SearchProduct } from '@/api/endpoints/search';
import { formatNaira } from '@/utils/format-naira';

/** Active filters (client-side over the returned result set — no refetch). */
export interface DiscoverFilters {
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  thrift: boolean;
}

export const EMPTY_FILTERS: DiscoverFilters = { thrift: false };

export const MIN_RATING = 1;
export const MAX_RATING = 5;

export interface RatingFilterOption {
  value: number;
  label: string;
}

/** Rating chips are single-select minimums; picking the active one clears it. */
export const RATING_FILTERS: RatingFilterOption[] = [
  { value: 4, label: '4★ & up' },
  { value: 3, label: '3★ & up' },
  { value: 2, label: '2★ & up' },
];

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toFiniteNumber(
  value: string | string[] | undefined,
): number | undefined {
  const raw = single(value);
  if (raw === undefined || raw.trim() === '') return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Non-negative price; bad (non-numeric) or out-of-range (negative) ignored. */
function parsePrice(value: string | string[] | undefined): number | undefined {
  const parsed = toFiniteNumber(value);
  if (parsed === undefined || parsed < 0) return undefined;
  return parsed;
}

/** Integer rating within [MIN_RATING, MAX_RATING]; bad/out-of-range ignored. */
function parseRating(value: string | string[] | undefined): number | undefined {
  const parsed = toFiniteNumber(value);
  if (
    parsed === undefined ||
    parsed < MIN_RATING ||
    parsed > MAX_RATING
  ) {
    return undefined;
  }
  return Math.floor(parsed);
}

export type RawFilterParams = Partial<
  Record<
    'minPrice' | 'maxPrice' | 'minRating' | 'thrift',
    string | string[] | undefined
  >
>;

/**
 * Reads filter values from URL params. Invalid or out-of-range values are
 * ignored (never crash); `thrift` is only `1`.
 */
export function parseFilters(raw: RawFilterParams): DiscoverFilters {
  return {
    minPrice: parsePrice(raw.minPrice),
    maxPrice: parsePrice(raw.maxPrice),
    minRating: parseRating(raw.minRating),
    thrift: single(raw.thrift) === '1',
  };
}

/** Parse a draft price input string (for the sheet); empty/invalid → undefined. */
export function parsePriceValue(value: string): number | undefined {
  return parsePrice(value);
}

export interface ActiveFilter {
  key: 'minPrice' | 'maxPrice' | 'minRating' | 'thrift';
  label: string;
}

/** Active filters as removable chip labels (for the chip row + badge count). */
export function activeFilters(filters: DiscoverFilters): ActiveFilter[] {
  const list: ActiveFilter[] = [];
  if (filters.minPrice !== undefined) {
    list.push({ key: 'minPrice', label: `Min ${formatNaira(filters.minPrice)}` });
  }
  if (filters.maxPrice !== undefined) {
    list.push({ key: 'maxPrice', label: `Max ${formatNaira(filters.maxPrice)}` });
  }
  if (filters.minRating !== undefined) {
    list.push({ key: 'minRating', label: `${filters.minRating}★ & up` });
  }
  if (filters.thrift) {
    list.push({ key: 'thrift', label: 'Thrift' });
  }
  return list;
}

export function countActiveFilters(filters: DiscoverFilters): number {
  return activeFilters(filters).length;
}

/** Serializes only active (non-default) filters to URL query entries. */
export function serializeFilters(
  filters: Partial<DiscoverFilters>,
): { key: string; value: string }[] {
  const parts: { key: string; value: string }[] = [];
  if (filters.minPrice !== undefined) {
    parts.push({ key: 'minPrice', value: String(filters.minPrice) });
  }
  if (filters.maxPrice !== undefined) {
    parts.push({ key: 'maxPrice', value: String(filters.maxPrice) });
  }
  if (filters.minRating !== undefined) {
    parts.push({ key: 'minRating', value: String(filters.minRating) });
  }
  if (filters.thrift) {
    parts.push({ key: 'thrift', value: '1' });
  }
  return parts;
}

function averageRating(ratings: readonly { rating: number }[]): number {
  if (ratings.length === 0) return 0;
  return (
    ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length
  );
}

/** Client-side filter over the returned set — never refetches. */
export function applyFilters(
  products: readonly SearchProduct[],
  filters: DiscoverFilters,
): SearchProduct[] {
  return products.filter((product) => {
    if (filters.thrift && !product.thrift) return false;
    if (filters.minPrice !== undefined && product.price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== undefined && product.price > filters.maxPrice) {
      return false;
    }
    if (
      filters.minRating !== undefined &&
      averageRating(product.ratings) < filters.minRating
    ) {
      return false;
    }
    return true;
  });
}
