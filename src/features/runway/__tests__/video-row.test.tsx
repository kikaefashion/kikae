import type { ReactNode } from 'react';

import { createVideoPlayer, type VideoPlayer } from 'expo-video';

import { runwayVideo } from '@/test-utils/msw/handlers';
import { render, screen, waitFor } from '@/test-utils/render';

import { VideoRow, type VideoRowProps } from '../video-row';

jest.mock('expo-router', () => ({
  useIsFocused: jest.fn(() => true),
  Link: ({ children }: { children: ReactNode }) => children,
}));

type TestPlayer = {
  status: string;
  play: jest.Mock;
  pause: jest.Mock;
};

function makePlayer(): TestPlayer {
  return createVideoPlayer('x') as unknown as TestPlayer;
}

function makeProps(overrides: Partial<VideoRowProps> = {}): VideoRowProps {
  return {
    video: runwayVideo,
    isActive: true,
    player: createVideoPlayer('x'),
    pageHeight: 800,
    shouldAutoplay: true,
    liked: false,
    likePending: false,
    storeName: 'Kiki Lagos',
    storeLogo: null,
    onLike: jest.fn(),
    onComment: jest.fn(),
    onShare: jest.fn(),
    onNext: jest.fn(),
    ...overrides,
  };
}

describe('VideoRow', () => {
  it('renders the store name and title', async () => {
    await render(<VideoRow {...makeProps()} />);
    expect(screen.getByText('Kiki Lagos')).toBeOnTheScreen();
    expect(screen.getByText('Test')).toBeOnTheScreen();
  });

  it('shows the error state with Retry and Next', async () => {
    const player = makePlayer();
    player.status = 'error';
    await render(
      <VideoRow {...makeProps({ player: player as unknown as VideoPlayer })} />,
    );
    expect(screen.getByText("Couldn't play this video")).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next' })).toBeOnTheScreen();
  });

  it('pauses when the row becomes inactive', async () => {
    const player = makePlayer();
    const { rerender } = await render(
      <VideoRow {...makeProps({ player: player as unknown as VideoPlayer })} />,
    );
    await waitFor(() => expect(player.play).toHaveBeenCalled());
    rerender(
      <VideoRow
        {...makeProps({ player: player as unknown as VideoPlayer, isActive: false })}
      />,
    );
    await waitFor(() => expect(player.pause).toHaveBeenCalled());
  });
});
