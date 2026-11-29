import type { ReactNode } from 'react';

import { runwayVideo } from '@/test-utils/msw/handlers';
import { render, screen } from '@/test-utils/render';

import { ShopRow } from '../shop-row';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));

describe('ShopRow', () => {
  it('renders a product tagged twice only once so keys stay unique', async () => {
    const { product } = runwayVideo.products[0];
    await render(<ShopRow products={[{ product }, { product }]} />);

    expect(
      screen.getAllByText('Beige Short Sleeve Polo Shirt'),
    ).toHaveLength(1);
  });
});
