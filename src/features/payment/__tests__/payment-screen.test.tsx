import type { ReactNode } from 'react';

import { fireEvent, render, screen } from '@/test-utils/render';

import { PaymentScreen } from '../payment-screen';
import { recordPaymentReturned } from '../recent-payment';

let mockParams: Record<string, string | string[]> = {};
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    replace: (href: unknown) => mockReplace(href),
    push: jest.fn(),
    back: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
  useCanGoBack: () => false,
  Link: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

jest.mock('../recent-payment', () => ({
  recordPaymentReturned: jest.fn(),
}));

const mockRecord = jest.mocked(recordPaymentReturned);

describe('PaymentScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
  });

  it('shows a neutral confirmation and never says success', async () => {
    mockParams = { reference: 'TX-1' };

    await render(<PaymentScreen />);

    expect(
      await screen.findByText("We're confirming your payment"),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        "This can take a moment. Please don't pay again. You'll find your order in your orders once it's confirmed.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Home' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Orders' })).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Contact support' }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/success/i)).not.toBeOnTheScreen();
    expect(mockRecord).toHaveBeenCalled();
  });

  it('shows not-found for a missing reference', async () => {
    await render(<PaymentScreen />);

    expect(
      await screen.findByText("We couldn't find that payment."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/success/i)).not.toBeOnTheScreen();
    expect(mockRecord).not.toHaveBeenCalled();
  });

  it('shows cancelled and Try again goes to checkout', async () => {
    mockParams = { reference: 'TX-1', cancelled: '1' };

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment cancelled')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(mockReplace).toHaveBeenCalledWith('/checkout');
    expect(screen.queryByText(/success/i)).not.toBeOnTheScreen();
  });
});
