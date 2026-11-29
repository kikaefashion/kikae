import { useEffect } from 'react';
import { http, HttpResponse } from 'msw';
import type { QueryClient } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { Text } from 'react-native';

import { clearSession, setSession } from '@/api/identity';
import type { RunwayVideo } from '@/api/endpoints/runway';
import { API_URL, runwayVideoTwo } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@/test-utils/render';

import { isRunwayLikedBy } from '../selectors';
import { useRunwayLike } from '../use-runway-like';

let client: QueryClient | null = null;

function Harness() {
  const queryClient = useQueryClient();
  const { toggle } = useRunwayLike(264);
  useEffect(() => {
    client = queryClient;
    queryClient.setQueryData(['runway'], [runwayVideoTwo]);
  }, [queryClient]);
  return (
    <Text onPress={() => toggle(runwayVideoTwo, false)}>toggle</Text>
  );
}

afterEach(() => {
  client = null;
  clearSession();
});

describe('useRunwayLike', () => {
  it('optimistically likes then applies the response count', async () => {
    setSession({ token: 't', userId: 264 });
    server.use(
      http.post(`${API_URL}/runway/like`, () =>
        HttpResponse.json({
          status: true,
          message: 'ok',
          data: { liked: true, total_likes: 2 },
        }),
      ),
    );

    await render(<Harness />);
    fireEvent.press(screen.getByText('toggle'));

    await waitFor(() => {
      const data = client!.getQueryData<RunwayVideo[]>(['runway'])!;
      expect(data[0].likes_count).toBe(2);
      expect(isRunwayLikedBy(data[0].likes, 264)).toBe(true);
    });
  });

  it('rolls back and toasts on failure', async () => {
    setSession({ token: 't', userId: 264 });
    server.use(
      http.post(`${API_URL}/runway/like`, () =>
        HttpResponse.json({ status: false, message: 'failed' }),
      ),
    );

    await render(<Harness />);
    fireEvent.press(screen.getByText('toggle'));

    await waitFor(() => {
      const data = client!.getQueryData<RunwayVideo[]>(['runway'])!;
      expect(data[0].likes_count).toBe(0);
      expect(isRunwayLikedBy(data[0].likes, 264)).toBe(false);
    });
    expect(
      screen.getByText("Couldn't update like. Try again."),
    ).toBeOnTheScreen();
  });

  it('allows one in-flight request per video (double-tap protection)', async () => {
    setSession({ token: 't', userId: 264 });
    let calls = 0;
    server.use(
      http.post(`${API_URL}/runway/like`, () => {
        calls += 1;
        return new Promise(() => {});
      }),
    );

    const { result } = await renderHook(() => useRunwayLike(264));
    act(() => {
      result.current.toggle(runwayVideoTwo, false);
      result.current.toggle(runwayVideoTwo, false);
    });

    expect(result.current.isPending(runwayVideoTwo.id)).toBe(true);
    await waitFor(() => expect(calls).toBe(1));
    expect(calls).toBe(1);
  });
});
