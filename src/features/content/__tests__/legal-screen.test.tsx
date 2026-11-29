import { render, screen } from '@/test-utils/render';

import { LegalScreen } from '../legal-screen';

jest.mock('expo-router', () => ({
  useCanGoBack: () => false,
  router: { replace: jest.fn(), back: jest.fn() },
}));

describe('LegalScreen', () => {
  it('renders the terms document', async () => {
    await render(<LegalScreen doc="terms" />);

    expect(
      screen.getByText('KIKAE APP TERMS AND CONDITIONS'),
    ).toBeOnTheScreen();
  });

  it('renders the privacy document', async () => {
    await render(<LegalScreen doc="privacy" />);

    expect(screen.getByText('KIKAE App – Privacy Policy')).toBeOnTheScreen();
  });
});
