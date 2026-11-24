import { useLocalSearchParams, type Href } from 'expo-router';

import { normalizeSort, type SortOption } from './selectors';

export interface DiscoverParams {
  q: string;
  category?: string;
  sub?: string;
  type?: string;
  sort: SortOption;
  /** Transient autofocus flag from the TopBar search icon. */
  focus: boolean;
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Reads the Discover URL params. Home sends `categoryId` — treated as an alias
 * of `category`. Empty/absent params resolve to the browse root.
 */
export function useDiscoverParams(): DiscoverParams {
  const params = useLocalSearchParams<{
    q?: string;
    category?: string;
    categoryId?: string;
    sub?: string;
    type?: string;
    sort?: string;
    focus?: string;
  }>();

  const q = single(params.q)?.trim() ?? '';
  const category = single(params.category) ?? single(params.categoryId);

  return {
    q,
    category: category || undefined,
    sub: single(params.sub),
    type: single(params.type),
    sort: normalizeSort(single(params.sort)),
    focus: single(params.focus) === '1',
  };
}

/** Builds the Discover href from a params subset (omitted keys are dropped). */
export function discoverHref(
  overrides: Partial<Pick<DiscoverParams, 'q' | 'category' | 'sub' | 'type' | 'sort'>>,
): Href {
  const parts: string[] = [];
  if (overrides.q) parts.push(`q=${encodeURIComponent(overrides.q)}`);
  if (overrides.category) {
    parts.push(`category=${encodeURIComponent(overrides.category)}`);
  }
  if (overrides.sub) parts.push(`sub=${encodeURIComponent(overrides.sub)}`);
  if (overrides.type) parts.push(`type=${encodeURIComponent(overrides.type)}`);
  if (overrides.sort && overrides.sort !== 'newest') {
    parts.push(`sort=${overrides.sort}`);
  }
  return `/discover${parts.length ? `?${parts.join('&')}` : ''}` as Href;
}
