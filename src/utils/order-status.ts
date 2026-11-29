import type { IconName } from '@/components/ui/icon';

/**
 * Order status normalization (backend-findings.md — Frontend API-client rules).
 *
 * General rule: `trim` → `toLowerCase` → spaces to `_` → map. Unknown values
 * map to `"unknown"` so the UI renders generically instead of crashing.
 */

export const ORDER_STATUSES = [
  'order_placed',
  'ready_for_delivery',
  'dispatched',
  'delivered',
  'service_booked',
  'service_pending',
  'settled',
  'unknown',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const KNOWN: Record<string, OrderStatus> = {
  order_placed: 'order_placed',
  ready_for_delivery: 'ready_for_delivery',
  dispatched: 'dispatched',
  delivered: 'delivered',
  service_booked: 'service_booked',
  service_pending: 'service_pending',
  settled: 'settled',
};

export function normalizeOrderStatus(raw: string): OrderStatus {
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, '_');
  return KNOWN[normalized] ?? 'unknown';
}

export interface OrderStatusMeta {
  label: string;
  icon: IconName;
}

/**
 * Label + icon per status. Unknown/missing renders a neutral "In progress" —
 * the raw backend string is never shown (components.md §6).
 */
export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  order_placed: { label: 'Order placed', icon: 'bag-check-outline' },
  ready_for_delivery: { label: 'Ready for delivery', icon: 'cube-outline' },
  dispatched: { label: 'Dispatched', icon: 'car-outline' },
  delivered: { label: 'Delivered', icon: 'checkmark-done-outline' },
  service_booked: { label: 'Service booked', icon: 'calendar-outline' },
  service_pending: { label: 'Service pending', icon: 'time-outline' },
  settled: { label: 'Settled', icon: 'checkmark-circle-outline' },
  unknown: { label: 'In progress', icon: 'hourglass-outline' },
};

/** Physical/product order lifecycle (audit F13). */
export const STANDARD_ORDER_FLOW: readonly OrderStatus[] = [
  'order_placed',
  'ready_for_delivery',
  'dispatched',
  'delivered',
  'settled',
];

/** Makeup service booking lifecycle (audit F13). */
export const SERVICE_ORDER_FLOW: readonly OrderStatus[] = [
  'service_booked',
  'service_pending',
  'settled',
];

/**
 * The flow to render for a status. Service statuses use the makeup flow; every
 * other status (including `settled`, which the DTO cannot disambiguate) uses
 * the standard flow.
 */
export function orderFlow(status: OrderStatus): readonly OrderStatus[] {
  return status === 'service_booked' || status === 'service_pending'
    ? SERVICE_ORDER_FLOW
    : STANDARD_ORDER_FLOW;
}
