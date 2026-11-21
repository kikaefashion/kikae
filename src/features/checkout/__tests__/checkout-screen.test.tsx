import type { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';

import { clearSession, setSession } from '@/api/identity';
import {
  API_URL,
  cartLine,
  currentUser,
  getAreasSuccess,
  getCartEmpty,
  getLogisticsSuccess,
  getLogisticStatesSuccess,
  getPaymentQuoteSuccess,
  normalProduct,
  productDetail,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { CheckoutScreen } from '../checkout-screen';

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockParams: Record<string, string | string[]> = {};

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: {
      push: (href: unknown) => mockPush(href),
      back: jest.fn(),
      replace: (href: unknown) => mockReplace(href),
    },
    useCanGoBack: () => false,
    useLocalSearchParams: () => mockParams,
    Link: ({ children }: { children: ReactNode }) => children,
    Redirect: ({ href }: { href: unknown }) => (
      <Text>{`redirect:${String(href)}`}</Text>
    ),
  };
});

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 375, height: 812, scale: 2, fontScale: 2 }),
}));

function getProduct(data: unknown) {
  return http.get(`${API_URL}/getProduct/:id`, () =>
    HttpResponse.json({ status: true, message: 'ok', data }),
  );
}

function getCart(lines: unknown[]) {
  return http.post(`${API_URL}/getCart`, () =>
    HttpResponse.json({ status: true, message: 'ok', data: lines }),
  );
}

describe('CheckoutScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearSession();
    mockParams = {};
  });

  it('renders a cart-mode checkout with items, address, delivery and a disabled Pay button', async () => {
    setSession({ token: 't', userId: 1 });
    const excluded = {
      ...cartLine,
      id: 739,
      product: {
        ...cartLine.product,
        id: 245,
        name: 'Makeup service',
        isMakeup: true,
      },
    };
    server.use(getCart([cartLine, excluded]), getLogisticStatesSuccess);

    await render(<CheckoutScreen />);

    expect(
      await screen.findByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.getByText("1 item isn't included")).toBeOnTheScreen();

    await waitFor(() =>
      expect(
        screen.getByRole('radio', { name: /1 Example Street/ }).props
          .accessibilityState,
      ).toMatchObject({ checked: true }),
    );

    expect(screen.getByText('Delivery')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Pay' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(screen.getByText('Choose a delivery area')).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('radio', { name: /2 Example Road/ }),
    );
    expect(
      screen.getByRole('radio', { name: /2 Example Road/ }).props
        .accessibilityState,
    ).toMatchObject({ checked: true });
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('prompts for delivery details instead of an error before a service is chosen', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getCart([cartLine]), getLogisticStatesSuccess);

    await render(<CheckoutScreen />);

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Show order details' }),
    );

    expect(
      await screen.findByText(
        'Select your state, area and delivery service to see your order summary',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load totals")).not.toBeOnTheScreen();
  });

  it('disables Pay with "Choose an address" when there are no addresses', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(
      getCart([cartLine]),
      getLogisticStatesSuccess,
      http.post(`${API_URL}/currentUser`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: { ...currentUser, addresses: [] },
        }),
      ),
    );

    await render(<CheckoutScreen />);

    expect(await screen.findByText('No addresses yet')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Pay' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(screen.getByText('Choose an address')).toBeOnTheScreen();
  });

  it('renders server totals verbatim and never calls payments/initiate', async () => {
    setSession({ token: 't', userId: 1 });
    const initiate = jest.fn();
    server.use(
      getCart([cartLine]),
      getLogisticStatesSuccess,
      getAreasSuccess,
      getLogisticsSuccess,
      getPaymentQuoteSuccess,
      http.post(`${API_URL}/payments/initiate`, async () => {
        initiate();
        return HttpResponse.json({ status: true });
      }),
    );

    await render(<CheckoutScreen />);

    await screen.findByText('Lagos');
    await fireEvent.press(await screen.findByRole('button', { name: 'Area' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Ikeja' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Delivery service' }),
    );
    await fireEvent.press(
      screen.getByRole('radio', { name: /Kikae Logistics/ }),
    );

    expect(await screen.findByText('₦14,000')).toBeOnTheScreen();
    expect(screen.getByText("Payment isn't available yet")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Show order details' }),
    );
    expect(screen.getByText('₦12,000')).toBeOnTheScreen();
    expect(screen.getByText('₦2,000')).toBeOnTheScreen();
    expect(screen.getByText('₦500')).toBeOnTheScreen();
    expect(screen.getByText('₦100')).toBeOnTheScreen();
    expect(screen.getByText('₦-600')).toBeOnTheScreen();
    expect(
      screen.getByText('Coupon applied! You saved ₦600'),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Pay' }));
    expect(initiate).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects an empty cart-mode checkout to /cart', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getCartEmpty);

    await render(<CheckoutScreen />);

    expect(await screen.findByText('redirect:/cart')).toBeOnTheScreen();
  });

  it('redirects a guest to login preserving the buyNow query string', async () => {
    mockParams = {
      mode: 'buyNow',
      product: '2',
      size: '4',
      color: '5',
      units: '1',
    };

    await render(<CheckoutScreen />);

    expect(
      screen.getByText(
        'redirect:/login?redirectTo=%2Fcheckout%3Fmode%3DbuyNow%26product%3D2%26size%3D4%26color%3D5%26units%3D1',
      ),
    ).toBeOnTheScreen();
  });

  it('rejects a buyNow intent for a non-free product', async () => {
    setSession({ token: 't', userId: 1 });
    mockParams = {
      mode: 'buyNow',
      product: '1',
      size: '0',
      color: '0',
      units: '1',
    };
    server.use(getProduct(normalProduct));

    await render(<CheckoutScreen />);

    expect(await screen.findByText('Checkout unavailable')).toBeOnTheScreen();
    expect(
      screen.getByText("This item can't be checked out."),
    ).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Go home' })).toBeOnTheScreen();
  });

  it('rejects a buyNow intent for a makeup product', async () => {
    setSession({ token: 't', userId: 1 });
    mockParams = {
      mode: 'buyNow',
      product: '248',
      size: '0',
      color: '0',
      units: '1',
    };
    server.use(getProduct(productDetail));

    await render(<CheckoutScreen />);

    expect(await screen.findByText('Checkout unavailable')).toBeOnTheScreen();
  });

  it('shows an error state for an invalid intent', async () => {
    setSession({ token: 't', userId: 1 });
    mockParams = {
      mode: 'buyNow',
      product: 'x',
      size: '0',
      color: '0',
      units: '1',
    };

    await render(<CheckoutScreen />);

    expect(await screen.findByText('Checkout unavailable')).toBeOnTheScreen();
    expect(
      screen.getByText("This checkout link isn't valid."),
    ).toBeOnTheScreen();
  });
});
