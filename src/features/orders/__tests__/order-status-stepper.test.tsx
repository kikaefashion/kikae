import { render, screen } from '@/test-utils/render';

import { OrderStatusStepper } from '../order-status-stepper';

describe('OrderStatusStepper', () => {
  it('renders the standard flow for a physical order', async () => {
    await render(<OrderStatusStepper status="dispatched" />);

    expect(screen.getByText('Order placed')).toBeOnTheScreen();
    expect(screen.getByText('Ready for delivery')).toBeOnTheScreen();
    expect(screen.getByText('Dispatched')).toBeOnTheScreen();
    expect(screen.getByText('Delivered')).toBeOnTheScreen();
    expect(screen.getByText('Settled')).toBeOnTheScreen();
  });

  it('renders the service flow for a makeup booking', async () => {
    await render(<OrderStatusStepper status="service_pending" />);

    expect(screen.getByText('Service booked')).toBeOnTheScreen();
    expect(screen.getByText('Service pending')).toBeOnTheScreen();
    expect(screen.getByText('Settled')).toBeOnTheScreen();
    expect(screen.queryByText('Order placed')).toBeNull();
    expect(screen.queryByText('Dispatched')).toBeNull();
  });

  it('renders a neutral In progress step for an unknown status', async () => {
    await render(<OrderStatusStepper status="unknown" />);

    expect(screen.getByText('In progress')).toBeOnTheScreen();
  });
});
