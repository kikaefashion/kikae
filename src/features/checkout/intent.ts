/**
 * Checkout intent resolution (Slice B). The only special mode is `buyNow`;
 * anything else is cart mode. The URL carries ids only — never prices, totals,
 * addresses or phone numbers — so a page refresh keeps the intent intact.
 */

export type CheckoutParams = Record<string, string | string[] | undefined>;

export type ParsedIntent =
  | { kind: 'cart' }
  | {
      kind: 'buyNow';
      productId: number;
      sizeId: number | null;
      colorId: number | null;
    }
  | { kind: 'invalid' };

function parseNonNegativeInt(value: string | string[] | undefined): number | null {
  if (typeof value !== 'string') return null;
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

function parsePositiveInt(value: string | string[] | undefined): number | null {
  const parsed = parseNonNegativeInt(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

/**
 * Validates the URL params: `mode=buyNow` only, `product` a positive integer id,
 * `size`/`color` non-negative ids (0 means none), and `units` fixed at 1.
 */
export function parseCheckoutIntent(params: CheckoutParams): ParsedIntent {
  const mode = typeof params.mode === 'string' ? params.mode : undefined;
  if (mode === 'buyNow') {
    const productId = parsePositiveInt(params.product);
    if (productId === null) return { kind: 'invalid' };

    if (parseNonNegativeInt(params.units) !== 1) return { kind: 'invalid' };

    const size = parseNonNegativeInt(params.size);
    const color = parseNonNegativeInt(params.color);
    if (size === null || color === null) return { kind: 'invalid' };

    return {
      kind: 'buyNow',
      productId,
      sizeId: size === 0 ? null : size,
      colorId: color === 0 ? null : color,
    };
  }

  return { kind: 'cart' };
}

/** Canonical checkout href (used for the `requireAuth` redirect target). */
export function checkoutHref(intent: ParsedIntent): string {
  if (intent.kind === 'buyNow') {
    return `/checkout?mode=buyNow&product=${intent.productId}&size=${intent.sizeId ?? 0}&color=${intent.colorId ?? 0}&units=1`;
  }
  return '/checkout';
}
