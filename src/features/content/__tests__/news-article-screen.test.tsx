import {
  getNewsArticleNotFound,
  getNewsArticleSuccess,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { render, screen } from '@/test-utils/render';

import { NewsArticleScreen } from '../news-article-screen';

jest.mock('expo-router', () => ({
  useCanGoBack: () => false,
  router: { replace: jest.fn(), back: jest.fn() },
}));

describe('NewsArticleScreen', () => {
  it('renders content as plain text (never HTML) and offers share', async () => {
    server.use(getNewsArticleSuccess);
    await render(<NewsArticleScreen id={1} />);

    expect(
      await screen.findByText('Ankara trends for the season'),
    ).toBeOnTheScreen();
    expect(screen.getByText('First paragraph.')).toBeOnTheScreen();
    expect(
      screen.getByText('Second paragraph with <b>plain text</b>.'),
    ).toBeOnTheScreen();
    // If the content were parsed as HTML, "plain text" would be a separate node.
    expect(screen.queryByText('plain text')).toBeNull();
    expect(screen.getByText('Share')).toBeOnTheScreen();
  });

  it('shows a neutral unavailable state for a not-found article', async () => {
    server.use(getNewsArticleNotFound);
    await render(<NewsArticleScreen id={999} />);

    expect(await screen.findByText('Article unavailable')).toBeOnTheScreen();
  });
});
