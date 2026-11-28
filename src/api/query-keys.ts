import type { PaymentProductInput } from '@/api/endpoints/payment-quote';
import type { SearchParams } from '@/api/endpoints/search';

/** Query-key factory — one place for all TanStack Query keys. */
export const queryKeys = {
  currentUser: ['currentUser'] as const,
  categories: ['categories'] as const,
  search: (params: SearchParams) => ['search', params] as const,
  home: ['home'] as const,
  banners: ['banners'] as const,
  product: (id: string | number) => ['product', id] as const,
  cart: ['cart'] as const,
  states: ['states'] as const,
  logisticStates: ['logisticStates'] as const,
  areas: (stateId: string | number) => ['areas', stateId] as const,
  logistics: (stateId: string | number, area: string) =>
    ['logistics', stateId, area] as const,
  paymentQuote: (products: PaymentProductInput[]) =>
    ['paymentQuote', products] as const,
  orders: ['orders'] as const,
  order: (id: string | number) => ['orders', id] as const,
  stores: ['stores'] as const,
  store: (id: string | number) => ['stores', id] as const,
  storeProducts: (id: string | number) => ['stores', id, 'products'] as const,
  storeFollowers: (id: string | number) => ['stores', id, 'followers'] as const,
  storeLikes: (id: string | number) => ['stores', id, 'likes'] as const,
  products: ['products'] as const,
  runway: ['runway'] as const,
  runwayStore: (storeId: string | number) => ['runway', { store: storeId }] as const,
  news: ['news'] as const,
  newsArticle: (id: string | number) => ['news', id] as const,
};
