import type { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';

import { clearSession, setSession } from '@/api/identity';
import {
  API_URL,
  cartLine,
  getCartEmpty,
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

  it('renders a cart-mode checkout with items, preselected address and a disabled Pay button', async () => {
    setSession({ token: 't', userId: 1 });
    const excluded = {
      ...cartLine,
      id: 739,
      product: { ...cartLine.product, id: 245, name: 'Makeup service', isMakeup: true },
    };
    server.use(getCart([cartLine, excluded]));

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

    expect(
      screen.getByRole('button', { name: 'Pay' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });

    // Selecting an address is local state only — no address data reaches a URL.
    await fireEvent.press(screen.getByRole('radio', { name: /2 Example Road/ }));
    expect(
      screen.getByRole('radio', { name: /2 Example Road/ }).props.accessibilityState,
    ).toMatchObject({ checked: true });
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
    mockParams = { mode: 'buyNow', product: '2', size: '4', color: '5', units: '1' };

    await render(<CheckoutScreen />);

    expect(
      screen.getByText(
        'redirect:/login?redirectTo=%2Fcheckout%3Fmode%3DbuyNow%26product%3D2%26size%3D4%26color%3D5%26units%3D1',
      ),
    ).toBeOnTheScreen();
  });

  it('rejects a buyNow intent for a non-free product', async () => {
    setSession({ token: 't', userId: 1 });
    mockParams = { mode: 'buyNow', product: '1', size: '0', color: '0', units: '1' };
    server.use(getProduct(normalProduct));

    await render(<CheckoutScreen />);

    expect(await screen.findByText('Checkout unavailable')).toBeOnTheScreen();
    expect(screen.getByText("This item can't be checked out.")).toBeOnTheScreen();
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
    mockParams = { mode: 'buyNow', product: 'x', size: '0', color: '0', units: '1' };

    await render(<CheckoutScreen />);

    expect(await screen.findByText('Checkout unavailable')).toBeOnTheScreen();
    expect(
      screen.getByText("This checkout link isn't valid."),
    ).toBeOnTheScreen();
  });
});
