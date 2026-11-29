import { http } from 'msw';

import { clearSession, setSession } from '@/api/identity';
import { server } from '@/test-utils/msw/server';
import {
  API_URL,
  runwayVideo,
  storeRunwayCommentFailure,
} from '@/test-utils/msw/handlers';
import { fireEvent, render, screen, waitFor } from '@/test-utils/render';

import { CommentsSheet } from '../comments-sheet';

// First render of the Sheet Modal is slow under cold start.
jest.setTimeout(60000);

function renderSheet(signedIn = true) {
  return render(
    <CommentsSheet
      video={runwayVideo}
      signedIn={signedIn}
      onClose={jest.fn()}
      onRequireAuth={jest.fn()}
    />,
  );
}

afterEach(() => clearSession());

describe('CommentsSheet', () => {
  it('renders comments as plain text with no links', async () => {
    await renderSheet();
    expect(screen.getByText('This is a comment')).toBeOnTheScreen();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('renders URL-like comment text as plain text', async () => {
    const urlVideo = {
      ...runwayVideo,
      comments: [
        { ...runwayVideo.comments[0], comment: 'visit https://example.com' },
      ],
    };
    await render(
      <CommentsSheet
        video={urlVideo}
        signedIn
        onClose={jest.fn()}
        onRequireAuth={jest.fn()}
      />,
    );
    expect(screen.getByText('visit https://example.com')).toBeOnTheScreen();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('disables send while empty', async () => {
    setSession({ token: 't', userId: 1 });
    await renderSheet();
    expect(screen.getByLabelText('Post comment')).toBeDisabled();
  });

  it('shows a pending draft and retry on failure', async () => {
    setSession({ token: 't', userId: 1 });
    server.use(storeRunwayCommentFailure);
    await renderSheet();
    await fireEvent.changeText(screen.getByLabelText('Comment text'), 'hello');
    await fireEvent.press(screen.getByLabelText('Post comment'));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen(),
    );
    expect(screen.getByText("Couldn't post")).toBeOnTheScreen();
  });

  it('appends the comment optimistically with a pending state', async () => {
    setSession({ token: 't', userId: 1 });
    // Never resolves so the optimistic draft stays pending.
    server.use(
      http.post(`${API_URL}/storeRunwayComments`, () => new Promise(() => {})),
    );
    await renderSheet();
    await fireEvent.changeText(screen.getByLabelText('Comment text'), 'nice look');
    await fireEvent.press(screen.getByLabelText('Post comment'));
    expect(screen.getByText('nice look')).toBeOnTheScreen();
    expect(screen.getByText('Posting…')).toBeOnTheScreen();
  });
});
