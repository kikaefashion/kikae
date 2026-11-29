import { checkoutHref, parseCheckoutIntent } from '../intent';

describe('parseCheckoutIntent', () => {
  it('defaults to cart mode', () => {
    expect(parseCheckoutIntent({})).toEqual({ kind: 'cart' });
    expect(parseCheckoutIntent({ mode: 'cart' })).toEqual({ kind: 'cart' });
  });

  it('parses a buyNow intent with size and colour ids', () => {
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '2',
        size: '4',
        color: '5',
        units: '1',
      }),
    ).toEqual({ kind: 'buyNow', productId: 2, sizeId: 4, colorId: 5 });
  });

  it('maps size/colour 0 to null (no option)', () => {
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '2',
        size: '0',
        color: '0',
        units: '1',
      }),
    ).toEqual({ kind: 'buyNow', productId: 2, sizeId: null, colorId: null });
  });

  it('rejects a bad product id', () => {
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: 'x',
        size: '4',
        color: '5',
        units: '1',
      }),
    ).toEqual({ kind: 'invalid' });
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '0',
        size: '4',
        color: '5',
        units: '1',
      }),
    ).toEqual({ kind: 'invalid' });
  });

  it('rejects units other than 1', () => {
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '2',
        size: '4',
        color: '5',
        units: '2',
      }),
    ).toEqual({ kind: 'invalid' });
    expect(
      parseCheckoutIntent({ mode: 'buyNow', product: '2', size: '4', color: '5' }),
    ).toEqual({ kind: 'invalid' });
  });

  it('rejects bad size or colour ids', () => {
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '2',
        size: 'x',
        color: '5',
        units: '1',
      }),
    ).toEqual({ kind: 'invalid' });
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '2',
        size: '4',
        color: '-1',
        units: '1',
      }),
    ).toEqual({ kind: 'invalid' });
  });

  it('never carries address or phone params into the intent', () => {
    expect(
      parseCheckoutIntent({
        mode: 'buyNow',
        product: '2',
        size: '4',
        color: '5',
        units: '1',
        address: '1 Example Street',
        phone: '2348000000000',
      }),
    ).toEqual({ kind: 'buyNow', productId: 2, sizeId: 4, colorId: 5 });
  });
});

describe('checkoutHref', () => {
  it('keeps the buyNow query string (ids only)', () => {
    expect(
      checkoutHref({ kind: 'buyNow', productId: 2, sizeId: 4, colorId: 5 }),
    ).toBe('/checkout?mode=buyNow&product=2&size=4&color=5&units=1');
  });

  it('returns /checkout for cart and invalid intents', () => {
    expect(checkoutHref({ kind: 'cart' })).toBe('/checkout');
    expect(checkoutHref({ kind: 'invalid' })).toBe('/checkout');
  });
});
