import { useLocalSearchParams, type Href } from 'expo-router';

import {
  parseMakeupFilters,
  serializeMakeupFilters,
  type MakeupFilters,
} from './filters';

/** Makeup tab URL state: only filters (sort is fixed to newest). */
export interface MakeupParams {
  filters: MakeupFilters;
}

export function useMakeupParams(): MakeupParams {
  const params = useLocalSearchParams<{
    state?: string | string[];
    area?: string | string[];
    offer?: string | string[];
    minPrice?: string | string[];
    maxPrice?: string | string[];
  }>();

  return {
    filters: parseMakeupFilters({
      state: params.state,
      area: params.area,
      offer: params.offer,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
    }),
  };
}

/** Builds the Makeup href from a filters subset (omitted keys are dropped). */
export function makeupHref(filters: Partial<MakeupFilters>): Href {
  const parts = serializeMakeupFilters(filters).map(
    ({ key, value }) => `${key}=${encodeURIComponent(value)}`,
  );
  return `/makeup${parts.length ? `?${parts.join('&')}` : ''}` as Href;
}
