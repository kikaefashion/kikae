import { clearSession, setSession } from '@/api/identity';
import { postRunwayComment } from '@/api/endpoints/runway';
import { server } from '@/test-utils/msw/server';
import { storeRunwayCommentSuccess } from '@/test-utils/msw/handlers';

afterEach(() => clearSession());

describe('comment privacy', () => {
  it('never logs comment text', async () => {
    setSession({ token: 't', userId: 264 });
    server.use(storeRunwayCommentSuccess);

    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});

    await postRunwayComment({
      runwayId: 24,
      comment: 'SECRET-PRIVATE-COMMENT',
    });

    const logged = [...warn.mock.calls, ...error.mock.calls].flat().join(' ');
    expect(logged).not.toContain('SECRET-PRIVATE-COMMENT');

    warn.mockRestore();
    error.mockRestore();
  });
});
