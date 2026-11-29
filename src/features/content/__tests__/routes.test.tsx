import LegalRoute from '@/app/legal/[doc]';
import NewsArticleRoute from '@/app/news/[id]';
import { render, screen } from '@/test-utils/render';

const params: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => params,
  useRouter: () => ({ push: jest.fn() }),
  useCanGoBack: () => false,
  router: { replace: jest.fn(), back: jest.fn() },
}));

describe('content route validation', () => {
  beforeEach(() => {
    for (const key of Object.keys(params)) delete params[key];
  });

  it('shows unavailable with no request for a malformed news id', async () => {
    params.id = 'not-a-number';
    await render(<NewsArticleRoute />);

    expect(screen.getByText('Article unavailable')).toBeOnTheScreen();
  });

  it('shows not-found for a legal doc outside the allowlist', async () => {
    params.doc = 'cookies';
    await render(<LegalRoute />);

    expect(screen.getByText('Page not found')).toBeOnTheScreen();
  });

  it('renders an allowed legal doc', async () => {
    params.doc = 'terms';
    await render(<LegalRoute />);

    expect(
      screen.getByText('KIKAE APP TERMS AND CONDITIONS'),
    ).toBeOnTheScreen();
  });
});
