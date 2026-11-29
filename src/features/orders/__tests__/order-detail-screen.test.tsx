import type { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';

import { clearSession, setSession } from '@/api/identity';
import { API_URL } from '@/test-utils/msw/handlers';
import {
  getUserOrderAdjustedTotal,
  getUserOrderNotFound,
  getUserOrdersServerError,
  orderFixture,
} from '@/test-utils/msw/orders';
import { server } from '@/test-utils/msw/server';
import { fireEvent, render, screen } from '@/test-utils/render';

import { OrderDetailScreen } from '../order-detail-screen';

const mockReplace = jest.fn();
let mockCanGoBack = false;
let mockParams: Record<string, string | string[]> = { id: '426' };

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: {
      push: jest.fn(),
      back: jest.fn(),
      replace: (href: unknown) => mockReplace(href),
    },
    useCanGoBack: () => mockCanGoBack,
    useLocalSearchParams: () => mockParams,
    Link: ({ children }: { children: ReactNode }) => children,
    Redirect: ({ href }: { href: unknown }) => (
      <Text>{`redirect:${String(href)}`}</Text>
    ),
  };
});

describe('OrderDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearSession();
    mockParams = { id: '426' };
  });

  it('renders a populated order with the stepper and totals (smoke)', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(
      http.post(`${API_URL}/getUserOrders`, () =>
        HttpResponse.json({ status: true, message: 'ok', data: orderFixture }),
      ),
    );

    await render(<OrderDetailScreen />);

    expect(await screen.findByText('Order #426')).toBeOnTheScreen();
    expect(
      screen.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Order placed')).toBeOnTheScreen();
    expect(screen.getByText('Order total')).toBeOnTheScreen();
    expect(screen.getByText('₦42,000')).toBeOnTheScreen();
  });

  it('shows the server total, not the recomputed sum of items', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getUserOrderAdjustedTotal);

    await render(<OrderDetailScreen />);

    // item.subtotal is ₦40,000 but the server order_total is ₦36,000.
    expect(await screen.findByText('₦40,000')).toBeOnTheScreen();
    expect(screen.getByText('₦36,000')).toBeOnTheScreen();
    expect(screen.getByText('₦38,000')).toBeOnTheScreen();
  });

  it('shows not-found for a missing order', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getUserOrderNotFound);

    await render(<OrderDetailScreen />);

    expect(await screen.findByText('Order not found')).toBeOnTheScreen();
  });

  it('shows an error state with Retry', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(getUserOrdersServerError);

    await render(<OrderDetailScreen />);

    expect(await screen.findByText('Something went wrong')).toBeOnTheScreen();
  });

  it('redirects a guest to login', async () => {
    await render(<OrderDetailScreen />);

    expect(
      screen.getByText('redirect:/login?redirectTo=%2Forders%2F426'),
    ).toBeOnTheScreen();
  });

  it('settles a service after one confirm', async () => {
    setSession({ token: 't', userId: 1 });
    let settleCalls = 0;
    server.use(
      http.post(`${API_URL}/getUserOrders`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: { ...orderFixture, status: 'service_pending' },
        }),
      ),
      http.post(`${API_URL}/updateOrder`, () => {
        settleCalls += 1;
        return HttpResponse.json({ status: true, message: 'Order updated' });
      }),
    );

    await render(<OrderDetailScreen />);
    await screen.findByText('Confirm Completed');

    await fireEvent.press(
      screen.getByRole('button', { name: 'Confirm Completed' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));

    expect(
      await screen.findByText('Service marked as complete'),
    ).toBeOnTheScreen();
    expect(settleCalls).toBe(1);
  });

  it('returns a delivered item after one confirm with a reason', async () => {
    setSession({ token: 't', userId: 1 });
    let returnCalls = 0;
    server.use(
      http.post(`${API_URL}/getUserOrders`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: { ...orderFixture, status: 'delivered' },
        }),
      ),
      http.post(`${API_URL}/returns`, () => {
        returnCalls += 1;
        return HttpResponse.json({ status: true, message: 'Return requested' });
      }),
    );

    await render(<OrderDetailScreen />);
    await screen.findByText('Return item');

    await fireEvent.press(screen.getByRole('button', { name: 'Return item' }));
    await fireEvent.changeText(
      screen.getByPlaceholderText('Type your reason here'),
      'Damaged in transit',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Return' }));

    expect(await screen.findByText('Return requested')).toBeOnTheScreen();
    expect(returnCalls).toBe(1);
  });
});
