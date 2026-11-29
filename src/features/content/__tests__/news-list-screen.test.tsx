import { fireEvent } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';

import {
  API_URL,
  getNewsListEmpty,
  getNewsListSuccess,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import { render, screen } from '@/test-utils/render';

import { NewsListScreen } from '../news-list-screen';

const pushedHrefs: string[] = [];

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: (href: unknown) => pushedHrefs.push(String(href)) }),
  useCanGoBack: () => false,
  router: { replace: jest.fn(), back: jest.fn() },
}));

describe('NewsListScreen', () => {
  beforeEach(() => {
    pushedHrefs.length = 0;
  });

  it('shows published stories and filters scheduled/draft items', async () => {
    server.use(getNewsListSuccess);
    await render(<NewsListScreen />);

    expect(
      await screen.findByText('Ankara trends for the season'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Scheduled story')).toBeNull();
    expect(screen.queryByText('Draft story')).toBeNull();
  });

  it('shows the empty state', async () => {
    server.use(getNewsListEmpty);
    await render(<NewsListScreen />);

    expect(await screen.findByText('No news yet')).toBeOnTheScreen();
  });

  it('shows an error state with Retry', async () => {
    server.use(
      http.get(`${API_URL}/customer/v2/browse/fashion-news`, () =>
        HttpResponse.json({ message: 'Server error' }, { status: 500 }),
      ),
    );
    await render(<NewsListScreen />);

    expect(await screen.findByText('Retry')).toBeOnTheScreen();
  });

  it('opens the article for a tapped card', async () => {
    server.use(getNewsListSuccess);
    await render(<NewsListScreen />);

    await fireEvent.press(
      await screen.findByRole('link', {
        name: 'Ankara trends for the season',
      }),
    );

    expect(pushedHrefs).toContain('/news/1');
  });
});
