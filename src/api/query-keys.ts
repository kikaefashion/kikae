/** Query-key factory — one place for all TanStack Query keys. */
export const queryKeys = {
  currentUser: ['currentUser'] as const,
  categories: ['categories'] as const,
  home: ['home'] as const,
  banners: ['banners'] as const,
  product: (id: string | number) => ['product', id] as const,
  cart: ['cart'] as const,
  states: ['states'] as const,
};
