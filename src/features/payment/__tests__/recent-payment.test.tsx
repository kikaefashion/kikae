import { act, render, screen } from '@/test-utils/render';

import {
  clearRecentPayment,
  RECENT_PAYMENT_LABEL,
  RECENT_PAYMENT_WINDOW_MS,
  RecentPaymentBanner,
  recordPaymentReturned,
} from '../recent-payment';

describe('RecentPaymentBanner', () => {
  beforeEach(() => {
    clearRecentPayment();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the banner after a recent payment return', async () => {
    recordPaymentReturned();
    await render(<RecentPaymentBanner />);
    expect(screen.getByText(RECENT_PAYMENT_LABEL)).toBeOnTheScreen();
  });

  it('hides the banner once the window expires', async () => {
    jest.useFakeTimers();
    recordPaymentReturned();
    await render(<RecentPaymentBanner />);

    expect(screen.getByText(RECENT_PAYMENT_LABEL)).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(RECENT_PAYMENT_WINDOW_MS + 1);
    });

    expect(screen.queryByText(RECENT_PAYMENT_LABEL)).not.toBeOnTheScreen();
  });
});
