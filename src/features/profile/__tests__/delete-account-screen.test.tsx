import { http, HttpResponse } from 'msw';

import { hasSession } from '@/api/identity';
import { render, screen, fireEvent, waitFor } from '@/test-utils/render';
import { server } from '@/test-utils/msw/server';
import { API_URL, currentUser } from '@/test-utils/msw/handlers';
import { endSession, persistSession } from '@/session/session-store';

import { DeleteAccountScreen } from '../delete/delete-account-screen';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  router: { replace: (href: unknown) => mockReplace(href) },
  useCanGoBack: () => false,
  Redirect: () => null,
}));

jest.mock('@/session/token-storage', () => ({
  tokenStorage: {
    getToken: jest.fn().mockResolvedValue(null),
    setToken: jest.fn().mockResolvedValue(undefined),
    removeToken: jest.fn().mockResolvedValue(undefined),
    getUserId: jest.fn().mockResolvedValue(null),
    setUserId: jest.fn().mockResolvedValue(undefined),
    removeUserId: jest.fn().mockResolvedValue(undefined),
  },
}));

async function signIn(storeId: string | null = null) {
  await persistSession({ token: 't', userId: 1 });
  server.use(
    http.post(`${API_URL}/currentUser`, () =>
      HttpResponse.json({
        status: true,
        message: 'ok',
        data: {
          ...currentUser,
          usertype: {
            id: storeId ? 2 : 1,
            name: storeId ? 'Vendor' : 'Customer',
            store_id: storeId,
          },
        },
      }),
    ),
  );
}

async function renderAndType(confirmation: string) {
  await render(<DeleteAccountScreen />);
  const input = await screen.findByLabelText('Type "DELETE" to confirm');
  await fireEvent.changeText(input, confirmation);
  return input;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await endSession();
});

describe('DeleteAccountScreen', () => {
  it('requires a typed confirmation (case insensitive)', async () => {
    await signIn();
    await renderAndType('');

    expect(screen.getByRole('button', { name: 'Delete account' })).toBeDisabled();

    await fireEvent.changeText(
      screen.getByLabelText('Type "DELETE" to confirm'),
      'delete',
    );
    expect(
      screen.getByRole('button', { name: 'Delete account' }),
    ).toBeEnabled();
  });

  it('shows the store-owner warning when the user owns a store', async () => {
    await signIn('store-1');
    await renderAndType('DELETE');

    expect(
      screen.getByText(/also deletes your store/),
    ).toBeOnTheScreen();
  });

  it('deletes with the real id, logs out fully and navigates on success', async () => {
    await signIn();
    let captured: unknown;
    let calls = 0;
    server.use(
      http.post(`${API_URL}/deleteUserAccount`, async ({ request }) => {
        calls += 1;
        captured = await request.json();
        return HttpResponse.json({ status: true, message: 'ok' });
      }),
    );

    await renderAndType('DELETE');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete account' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/profile'));
    expect(captured).toEqual({ user_id: 1 });
    expect(calls).toBe(1);
    expect(hasSession()).toBe(false);
  });

  it('does not log out on failure', async () => {
    await signIn();
    server.use(
      http.post(`${API_URL}/deleteUserAccount`, () =>
        HttpResponse.json({ status: false, message: 'failed' }),
      ),
    );

    await renderAndType('DELETE');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete account' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));

    expect(
      await screen.findByText("Couldn't delete your account. Try again."),
    ).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(hasSession()).toBe(true);
  });
});
