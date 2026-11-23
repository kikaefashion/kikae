import type { Order } from '@/api/endpoints/orders';

/** Number of orders shown per client-side slice (no backend pagination). */
export const ORDERS_PAGE_SIZE = 10;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Short, deterministic local date ("21 Nov 2026"); empty on an invalid date. */
export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Newest first — the backend returns no guaranteed order for `{user_id}`. */
export function newestFirst(orders: Order[]): Order[] {
  return [...orders].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

/** Client-side page: the first `count` orders of a sorted list. */
export function visibleOrders(orders: Order[], count: number): Order[] {
  return orders.slice(0, count);
}
