import type { ReactNode } from 'react';

import { act, render, screen, waitFor } from '@/test-utils/render';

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
  it('shows success only via the verify contract and removes the reference', async () => {
    mockParams = { reference: 'TX-1' };
    mockVerify.mockResolvedValue({ kind: 'success' });

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment successful')).toBeOnTheScreen();
    expect(screen.getByText(/TX-1/)).toBeOnTheScreen();
    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('TX-1'));
  });

  it('shows failed on a terminal failure, with Try again, and removes the reference', async () => {
    mockParams = { reference: 'TX-1' };
    mockVerify.mockResolvedValue({ kind: 'failed', reason: 'failed' });

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment failed')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('TX-1'));
  });

  it('a cancelled flow runs exactly one verify and keeps the reference', async () => {
    mockParams = { reference: 'TX-1', cancelled: '1' };
    mockVerify.mockResolvedValue({ kind: 'failed', reason: 'failed' });

    await render(<PaymentScreen />);

    expect(await screen.findByText('Payment cancelled')).toBeOnTheScreen();
    expect(mockVerify).toHaveBeenCalledTimes(1);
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
