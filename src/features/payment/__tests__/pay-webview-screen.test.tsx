import { fireEvent, render, screen } from '@/test-utils/render';

import { PayWebViewScreen } from '../pay-webview-screen';

const mockInvalidateQueries = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockParams: Record<string, string | string[]> = {};
let mockCanGoBack = true;

jest.mock('@tanstack/react-query', () => {
  const actual = jest.requireActual('@tanstack/react-query');
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
  };
});

jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    replace: (href: unknown) => mockReplace(href),
    push: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
  useCanGoBack: () => mockCanGoBack,
}));

jest.mock('react-native-webview', () => {
  const { View } = jest.requireActual('react-native');
  return { WebView: () => <View /> };
});

describe('PayWebViewScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    mockCanGoBack = true;
  });

  it('renders the WebView screen with the authorization URL (smoke)', async () => {
    mockParams = { url: 'https://checkout.paystack.com/token', mode: 'cart' };

    await render(<PayWebViewScreen />);

    expect(screen.getByText('Pay')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Close' })).toBeOnTheScreen();
    expect(
      screen.queryByText("Couldn't open the payment page."),
    ).not.toBeOnTheScreen();
  });

  it('closing invalidates the cart and orders and makes no network request', async () => {
    mockParams = { url: 'https://checkout.paystack.com/token', mode: 'cart' };
    const fetchSpy = jest.spyOn(globalThis, 'fetch');

    await render(<PayWebViewScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['cart'] });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ['orders'],
    });
    expect(mockInvalidateQueries).toHaveBeenCalledTimes(2);
    expect(mockBack).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('cart-mode close pops back to checkout', async () => {
    mockParams = { url: 'https://checkout.paystack.com/token', mode: 'cart' };

    await render(<PayWebViewScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

    expect(mockBack).toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('cart-mode close falls back to checkout when there is no history', async () => {
    mockParams = { url: 'https://checkout.paystack.com/token', mode: 'cart' };
    mockCanGoBack = false;

    await render(<PayWebViewScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/checkout');
  });

  it('buyNow close invalidates the product and replaces with the product route', async () => {
    mockParams = {
      url: 'https://checkout.paystack.com/token',
      mode: 'buyNow',
      product: '2',
    };

    await render(<PayWebViewScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['cart'] });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ['orders'],
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ['product', 2],
    });
    expect(mockReplace).toHaveBeenCalledWith('/product/2');
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('contains no payment status copy', async () => {
    mockParams = { url: 'https://checkout.paystack.com/token', mode: 'cart' };

    await render(<PayWebViewScreen />);

    expect(
      screen.queryByText(/success|cancelled|confirmed|confirming|failed/i),
    ).not.toBeOnTheScreen();
  });
});
