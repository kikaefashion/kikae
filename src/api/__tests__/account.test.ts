import { http, HttpResponse } from 'msw';

import { setSession, clearSession } from '@/api/identity';
import {
  buildEditProfileBody,
  changePassword,
  deleteAccount,
  updateAccount,
} from '@/api/endpoints/account';
import { server } from '@/test-utils/msw/server';
import { API_URL } from '@/test-utils/msw/handlers';
import { adminUpdateUserSuccess } from '@/test-utils/msw/account';

describe('buildEditProfileBody', () => {
  it('sends only the editable fields even when privileged fields are present', () => {
    expect(
      buildEditProfileBody(
        {
          fname: 'Ada',
          email: 'evil@example.com',
          usertype_id: 2,
          isAdmin: true,
          status: false,
          deactivate: true,
        },
        1,
      ),
    ).toEqual({ id: 1, fname: 'Ada' });
  });

  it('returns only the id for non-object input', () => {
    expect(buildEditProfileBody(null, 7)).toEqual({ id: 7 });
  });
});

describe('updateAccount', () => {
  afterEach(() => clearSession());

  it('sends only the changed editable fields plus the real id', async () => {
    let captured: unknown;
    server.use(
      http.post(`${API_URL}/adminUpdateUser`, async ({ request }) => {
        captured = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'ok',
          data: { id: 1, fname: 'Ada', lname: 'Okafor' },
        });
      }),
    );
    setSession({ token: 't', userId: 42 });

    await updateAccount({ fname: 'Ada' });

    expect(captured).toEqual({ id: 42, fname: 'Ada' });
  });

  it('strips private fields from the response', async () => {
    server.use(adminUpdateUserSuccess);
    const result = await updateAccount({ fname: 'Ada' }, 1);

    expect(result).not.toHaveProperty('code');
    expect(result).not.toHaveProperty('email_verification_code');
    expect(result.fname).toBe('Ada');
  });
});

describe('changePassword', () => {
  afterEach(() => clearSession());

  it('sends the exact legacy body with the real id', async () => {
    let captured: unknown;
    server.use(
      http.post(`${API_URL}/changePassword`, async ({ request }) => {
        captured = await request.json();
        return HttpResponse.json({ status: true, message: 'ok' });
      }),
    );
    setSession({ token: 't', userId: 9 });

    await changePassword({
      currentPassword: 'Old1!',
      newPassword: 'New1!',
      newPasswordConfirmation: 'New1!',
    });

    expect(captured).toEqual({
      id: 9,
      current_password: 'Old1!',
      new_password: 'New1!',
      new_password_confirmation: 'New1!',
    });
  });

  it('resolves when the backend returns the full user (integer status + private fields)', async () => {
    server.use(
      http.post(`${API_URL}/changePassword`, () =>
        HttpResponse.json({
          status: true,
          message: 'Password changed.',
          data: {
            id: 9,
            status: 1,
            email: 'a@x.com',
            fname: 'Ada',
            code: '123456',
            email_verification_code: '654321',
          },
        }),
      ),
    );
    setSession({ token: 't', userId: 9 });

    await expect(
      changePassword({
        currentPassword: 'Old1!',
        newPassword: 'New1!',
        newPasswordConfirmation: 'New1!',
      }),
    ).resolves.toBeUndefined();
  });

  it('rejects when the backend reports an incorrect current password', async () => {
    server.use(
      http.post(`${API_URL}/changePassword`, () =>
        HttpResponse.json({
          status: false,
          message: 'Your current password is incorrect.',
        }),
      ),
    );
    setSession({ token: 't', userId: 9 });

    await expect(
      changePassword({
        currentPassword: 'Wrong1!',
        newPassword: 'New1!',
        newPasswordConfirmation: 'New1!',
      }),
    ).rejects.toMatchObject({ kind: 'api' });
  });
});

describe('deleteAccount', () => {
  afterEach(() => clearSession());

  it('sends the real signed-in id in user_id', async () => {
    let captured: unknown;
    server.use(
      http.post(`${API_URL}/deleteUserAccount`, async ({ request }) => {
        captured = await request.json();
        return HttpResponse.json({ status: true, message: 'ok' });
      }),
    );
    setSession({ token: 't', userId: 42 });

    await deleteAccount();

    expect(captured).toEqual({ user_id: 42 });
  });

  it('resolves when the backend returns data: null', async () => {
    server.use(
      http.post(`${API_URL}/deleteUserAccount`, () =>
        HttpResponse.json({ status: true, message: 'ok', data: null }),
      ),
    );
    setSession({ token: 't', userId: 42 });

    await expect(deleteAccount()).resolves.toBeUndefined();
  });
});
