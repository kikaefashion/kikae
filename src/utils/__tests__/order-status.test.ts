import {
  normalizeOrderStatus,
  ORDER_STATUS_META,
  orderFlow,
  SERVICE_ORDER_FLOW,
  STANDARD_ORDER_FLOW,
} from '../order-status';

describe('normalizeOrderStatus', () => {
  it('normalizes the "Order placed" DB default to order_placed', () => {
    expect(normalizeOrderStatus('Order placed')).toBe('order_placed');
  });

  it('lowercases, trims and replaces spaces with underscores', () => {
    expect(normalizeOrderStatus('  Ready For Delivery ')).toBe(
      'ready_for_delivery',
    );
    expect(normalizeOrderStatus('SERVICE_BOOKED')).toBe('service_booked');
  });

  it('passes known snake_case values through', () => {
    expect(normalizeOrderStatus('settled')).toBe('settled');
    expect(normalizeOrderStatus('dispatched')).toBe('dispatched');
  });

  it('maps unknown values to unknown', () => {
    expect(normalizeOrderStatus('weird-status')).toBe('unknown');
    expect(normalizeOrderStatus('')).toBe('unknown');
  });
});

describe('ORDER_STATUS_META', () => {
  it('labels every known status and never leaks the raw backend text', () => {
    expect(ORDER_STATUS_META.order_placed.label).toBe('Order placed');
    expect(ORDER_STATUS_META.ready_for_delivery.label).toBe(
      'Ready for delivery',
    );
    expect(ORDER_STATUS_META.dispatched.label).toBe('Dispatched');
    expect(ORDER_STATUS_META.delivered.label).toBe('Delivered');
    expect(ORDER_STATUS_META.service_booked.label).toBe('Service booked');
    expect(ORDER_STATUS_META.service_pending.label).toBe('Service pending');
    expect(ORDER_STATUS_META.settled.label).toBe('Settled');
  });

  it('renders a neutral "In progress" for unknown', () => {
    expect(ORDER_STATUS_META.unknown.label).toBe('In progress');
    // The raw backend string is never used as a label.
    expect(ORDER_STATUS_META.unknown.label).not.toBe('unknown');
  });

  it('gives every status an icon (never color alone)', () => {
    for (const meta of Object.values(ORDER_STATUS_META)) {
      expect(meta.icon.length).toBeGreaterThan(0);
    }
  });
});

describe('orderFlow', () => {
  it('uses the standard flow for physical orders', () => {
    expect(orderFlow('order_placed')).toBe(STANDARD_ORDER_FLOW);
    expect(orderFlow('dispatched')).toBe(STANDARD_ORDER_FLOW);
    expect(orderFlow('delivered')).toBe(STANDARD_ORDER_FLOW);
  });

  it('uses the service flow for makeup bookings', () => {
    expect(orderFlow('service_booked')).toBe(SERVICE_ORDER_FLOW);
    expect(orderFlow('service_pending')).toBe(SERVICE_ORDER_FLOW);
  });
});
