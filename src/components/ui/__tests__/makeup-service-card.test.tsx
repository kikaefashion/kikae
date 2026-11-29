import { render, screen } from '@/test-utils/render';

import { MakeupServiceCard } from '../makeup-service-card';

describe('MakeupServiceCard', () => {
  it('shows the name and price with no cart or booking actions', async () => {
    await render(
      <MakeupServiceCard
        service={{
          id: 244,
          name: 'Glam bridal makeup',
          price: 25000,
          imageUrl: 'profile-pic/makeup.webp',
        }}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'Glam bridal makeup, ₦25,000' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('₦25,000')).toBeOnTheScreen();

    expect(screen.queryByRole('button', { name: 'Add to cart' })).toBeNull();
    expect(screen.queryByRole('button', { name: /book/i })).toBeNull();
  });
});
