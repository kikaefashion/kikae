import type { ReactNode } from 'react';

import { act, fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { markConfirmedReference } from '../confirmed';
import { PaymentScreen } from '../payment-screen';
import { fetchVerifyOutcome } from '../verify';
import { removePendingReference } from '../pending';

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

jest.mock('../verify', () => ({
  fetchVerifyOutcome: jest.fn(),
}));
jest.mock('../pending', () => ({
  removePendingReference: jest.fn().mockResolvedValue(undefined),
}));

const mockVerify = jest.mocked(fetchVerifyOutcome);
const mockRemove = jest.mocked(removePendingReference);

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  mockVerify.mockResolvedValue({ kind: 'pending', reason: 'unknown-shape' });
});

describe('PaymentScreen', () => {
  it('a callback return verifies once and shows success, removing the reference', async () => {
    mockParams = { reference: 'TX-1' };
    mockVerify.mockResolvedValue({ kind: 'success' });

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment successful')).toBeOnTheScreen();
    expect(screen.getByText(/TX-1/)).toBeOnTheScreen();
    expect(mockVerify).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('TX-1'));
  });

  it('failed shows Try again → checkout and never re-verifies', async () => {
    mockParams = { reference: 'TX-1' };
    mockVerify.mockResolvedValue({ kind: 'failed', reason: 'failed' });

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment failed')).toBeOnTheScreen();
    expect(mockVerify).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('TX-1'));

    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(mockReplace).toHaveBeenCalledWith('/checkout');
    expect(mockVerify).toHaveBeenCalledTimes(1);
  });

  it('already processed shows the neutral state, not success', async () => {
    mockParams = { reference: 'TX-2' };
    mockVerify.mockResolvedValue({ kind: 'already-processed' });

    await render(<PaymentScreen />);

    expect(
      await screen.findByText('Payment already processed'),
    ).toBeOnTheScreen();
    expect(screen.getByText(/check your orders/)).toBeOnTheScreen();
    expect(screen.getByText(/TX-2/)).toBeOnTheScreen();
    expect(screen.queryByText('Payment successful')).not.toBeOnTheScreen();
    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('TX-2'));
  });

  it('already processed becomes success only for a session-confirmed reference', async () => {
    markConfirmedReference('TX-3');
    mockParams = { reference: 'TX-3' };
    mockVerify.mockResolvedValue({ kind: 'already-processed' });

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment successful')).toBeOnTheScreen();
  });

  it('cancel makes no verify request and keeps the reference', async () => {
    mockParams = { reference: 'TX-1', cancelled: '1' };

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment cancelled')).toBeOnTheScreen();
    expect(screen.getByText(/If you were charged/)).toBeOnTheScreen();
    expect(mockVerify).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('times out after the bounded attempts and never loops', async () => {
    jest.useFakeTimers();
    mockParams = { reference: 'TX-1' };
    mockVerify.mockResolvedValue({ kind: 'pending', reason: 'unknown-shape' });

    await render(<PaymentScreen />);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5000);
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(15000);
    });

    expect(
      await screen.findByText('Taking longer than expected'),
    ).toBeOnTheScreen();
    expect(mockVerify).toHaveBeenCalledTimes(3);
    expect(mockRemove).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('treats an unknown verify shape as pending, never success', async () => {
    mockParams = { reference: 'TX-1' };
    mockVerify.mockResolvedValue({ kind: 'pending', reason: 'unknown-shape' });

    await render(<PaymentScreen />);
    await waitFor(() => expect(mockVerify).toHaveBeenCalled());
    expect(screen.queryByText('Payment successful')).not.toBeOnTheScreen();
  });

  it('shows not-found for a missing reference', async () => {
    mockParams = {};
    await render(<PaymentScreen />);
    expect(
      await screen.findByText("We couldn't find that payment."),
    ).toBeOnTheScreen();
    expect(mockVerify).not.toHaveBeenCalled();
  });
});
