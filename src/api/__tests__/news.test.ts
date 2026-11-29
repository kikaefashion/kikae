import {
  getNewsArticleNotFound,
  getNewsArticleSuccess,
  getNewsListSuccess,
} from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

import {
  fetchNewsArticle,
  fetchNewsList,
  NewsListItemSchema,
} from '../endpoints/news';

describe('NewsListItemSchema', () => {
  it('drops content and unknown fields (privacy)', () => {
    const parsed = NewsListItemSchema.parse({
      id: 1,
      title: 'T',
      content: 'should never reach state',
      excerpt: null,
      image: null,
      status: 'published',
      published_at: '2026-01-01T00:00:00.000000Z',
      author: 'Ada',
      updated_at: '2026-01-02T00:00:00.000000Z',
      author_id: 99,
    });

    expect(parsed).not.toHaveProperty('content');
    expect(parsed).not.toHaveProperty('updated_at');
    expect(parsed).not.toHaveProperty('author_id');
    expect(parsed.excerpt).toBe('');
    expect(parsed.image).toBe('');
    expect(parsed.author).toBe('Ada');
  });
});

describe('fetchNewsList', () => {
  it('returns a parsed page without content', async () => {
    server.use(getNewsListSuccess);
    const page = await fetchNewsList(1);

    expect(page.current_page).toBe(1);
    expect(page.data[0].title).toBe('Ankara trends for the season');
    expect(page.data[0]).not.toHaveProperty('content');
  });
});

describe('fetchNewsArticle', () => {
  it('returns the article with content', async () => {
    server.use(getNewsArticleSuccess);
    const article = await fetchNewsArticle(1);

    expect(article.content).toContain('First paragraph.');
  });

  it('rejects a not-found article', async () => {
    server.use(getNewsArticleNotFound);
    await expect(fetchNewsArticle(999)).rejects.toMatchObject({
      kind: 'http',
      status: 404,
    });
  });
});
