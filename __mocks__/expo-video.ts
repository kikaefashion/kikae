/**
 * Manual Jest mock for `expo-video`. Replaces the native player with a plain
 * object so tests never construct a real video player. `createVideoPlayer` is a
 * `jest.fn` so tests can assert player creation/reuse and call `release`.
 */

export interface MockVideoPlayer {
  source: unknown;
  playing: boolean;
  loop: boolean;
  muted: boolean;
  currentTime: number;
  duration: number;
  status: string;
  audioMixingMode: string;
  volume: number;
  play: jest.Mock;
  pause: jest.Mock;
  replace: jest.Mock;
  release: jest.Mock;
  seekBy: jest.Mock;
  addListener: jest.Mock;
}

function makePlayer(source: unknown): MockVideoPlayer {
  return {
    source,
    playing: false,
    loop: false,
    muted: false,
    currentTime: 0,
    duration: 0,
    status: 'readyToPlay',
    audioMixingMode: 'auto',
    volume: 1,
    play: jest.fn(),
    pause: jest.fn(),
    replace: jest.fn(),
    release: jest.fn(),
    seekBy: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  };
}

export const createVideoPlayer = jest.fn((source: unknown) =>
  makePlayer(source),
);

export const useVideoPlayer = jest.fn((source: unknown) =>
  createVideoPlayer(source),
);

export function VideoView(_props: unknown): null {
  return null;
}

export const isPictureInPictureSupported = jest.fn(() => false);
export const clearVideoCacheAsync = jest.fn(() => Promise.resolve());
export const setVideoCacheSizeAsync = jest.fn(() => Promise.resolve());
export const getCurrentVideoCacheSize = jest.fn(() => Promise.resolve(0));
