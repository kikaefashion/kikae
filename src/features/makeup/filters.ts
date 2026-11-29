import type { ProductListItem } from '@/api/endpoints/products';
import { formatNaira } from '@/utils/format-naira';

/**
 * The Makeup tab's client-side filters and sort — one pure module, never
 * refetches. Filters run over the already-approved `isMakeup` services:
 * price range, state, coverage area, and service type (home service / studio).
 * Sort is fixed to newest (id desc) to match the old tab's ordering.
 */

export type OfferFilter = 'home' | 'studio';

export interface MakeupFilters {
  state?: string;
  area?: string;
  offer?: OfferFilter;
  minPrice?: number;
  maxPrice?: number;
}

export const EMPTY_MAKEUP_FILTERS: MakeupFilters = {};

export const OFFER_FILTERS: { value: OfferFilter; label: string }[] = [
  { value: 'home', label: 'Home service' },
  { value: 'studio', label: 'Studio' },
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

function parseOffer(
  value: string | string[] | undefined,
): OfferFilter | undefined {
  const raw = single(value);
  return raw === 'home' || raw === 'studio' ? raw : undefined;
}

export type RawMakeupFilterParams = Partial<
  Record<
    'state' | 'area' | 'offer' | 'minPrice' | 'maxPrice',
    string | string[] | undefined
  >
>;

/** Reads filter values from URL params; invalid values are ignored (never crash). */
export function parseMakeupFilters(raw: RawMakeupFilterParams): MakeupFilters {
  return {
    state: single(raw.state)?.trim() || undefined,
    area: single(raw.area)?.trim() || undefined,
    offer: parseOffer(raw.offer),
    minPrice: parsePrice(raw.minPrice),
    maxPrice: parsePrice(raw.maxPrice),
  };
}

/** Parse a draft price input string (for the sheet); empty/invalid → undefined. */
export function parsePriceValue(value: string): number | undefined {
  return parsePrice(value);
}

export interface ActiveMakeupFilter {
  key: 'state' | 'area' | 'offer' | 'minPrice' | 'maxPrice';
  label: string;
}

export function activeMakeupFilters(
  filters: MakeupFilters,
): ActiveMakeupFilter[] {
  const list: ActiveMakeupFilter[] = [];
  if (filters.state) list.push({ key: 'state', label: filters.state });
  if (filters.area) list.push({ key: 'area', label: filters.area });
  if (filters.offer) {
    const option = OFFER_FILTERS.find((entry) => entry.value === filters.offer);
    list.push({ key: 'offer', label: option?.label ?? filters.offer });
  }
  if (filters.minPrice !== undefined) {
    list.push({ key: 'minPrice', label: `Min ${formatNaira(filters.minPrice)}` });
  }
  if (filters.maxPrice !== undefined) {
    list.push({ key: 'maxPrice', label: `Max ${formatNaira(filters.maxPrice)}` });
  }
  return list;
}

export function countActiveMakeupFilters(filters: MakeupFilters): number {
  return activeMakeupFilters(filters).length;
}

/** Serializes only active (non-default) filters to URL query entries. */
export function serializeMakeupFilters(
  filters: Partial<MakeupFilters>,
): { key: string; value: string }[] {
  const parts: { key: string; value: string }[] = [];
  if (filters.state) parts.push({ key: 'state', value: filters.state });
  if (filters.area) parts.push({ key: 'area', value: filters.area });
  if (filters.offer) parts.push({ key: 'offer', value: filters.offer });
  if (filters.minPrice !== undefined) {
    parts.push({ key: 'minPrice', value: String(filters.minPrice) });
  }
  if (filters.maxPrice !== undefined) {
    parts.push({ key: 'maxPrice', value: String(filters.maxPrice) });
  }
  return parts;
}

/** The state name shown for a product, from the product or its store. */
export function resolveStateName(product: ProductListItem): string | null {
  return product.state?.name ?? product.shop?.state?.name ?? null;
}

function matchesOffer(product: ProductListItem, offer: OfferFilter): boolean {
  const value = product.offer;
  if (offer === 'home') return value === 'home' || value === 'both';
  return value === 'studio' || value === 'both';
}

/** Client-side filter over the returned services — never refetches. */
export function applyMakeupFilters(
  products: readonly ProductListItem[],
  filters: MakeupFilters,
): ProductListItem[] {
  return products.filter((product) => {
    if (filters.state) {
      const stateName = filters.state;
      const state = resolveStateName(product);
      if (!state || state.toLowerCase() !== stateName.toLowerCase()) return false;
    }
    if (filters.area) {
      const area = filters.area;
      const hasArea = product.coverages.some(
        (coverage) => coverage.area.toLowerCase() === area.toLowerCase(),
      );
      if (!hasArea) return false;
    }
    if (filters.offer && !matchesOffer(product, filters.offer)) return false;
    if (filters.minPrice !== undefined && product.price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== undefined && product.price > filters.maxPrice) {
      return false;
    }
    return true;
  });
}

/** Newest first (id desc) — the old tab's ordering (backend `id DESC`). */
export function sortMakeupServices(
  products: readonly ProductListItem[],
): ProductListItem[] {
  return [...products].sort((a, b) => Number(b.id) - Number(a.id));
}
