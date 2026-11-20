import type { PaymentProductInput } from '@/api/endpoints/payment-quote';

/** Preflight products for cart mode: every included line, ids + units + area. */
export function buildCartProducts(
  lines: { product: { id: string | number }; units: number }[],
  areaId: string | number,
): PaymentProductInput[] {
  return lines.map((line) => ({
    product_id: line.product.id,
    units: line.units,
    area_id: areaId,
  }));
}

/** Preflight products for buyNow mode: the freebie, fixed quantity 1. */
export function buildBuyNowProducts(
  product: { id: string | number },
  areaId: string | number,
): PaymentProductInput[] {
  return [{ product_id: product.id, units: 1, area_id: areaId }];
}

/** Why the (Slice B) Pay button is disabled. */
export function deliveryPayReason(
  hasAddress: boolean,
  hasArea: boolean,
): string {
  if (!hasAddress) return 'Choose an address';
  if (!hasArea) return 'Choose a delivery area';
  return "Payment isn't available yet";
}
