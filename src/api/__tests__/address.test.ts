import { http, HttpResponse } from 'msw';

import {
  AddressSchema,
  addUserAddress,
  deleteUserAddress,
  fetchStates,
  updateUserAddress,
} from '../endpoints/address';
import { clearSession, setSession } from '../identity';
import { API_URL, getStatesSuccess } from '@/test-utils/msw/handlers';
import { server } from '@/test-utils/msw/server';

const input = {
  address: '1 Example Street',
  stateId: 25,
  fname: 'Test',
  lname: 'User',
  phone: '234,8000000000',
  city: 'Ikeja',
  info: '',
  isDefault: true,
};

describe('address endpoints', () => {
  beforeEach(() => {
    clearSession();
  });

  it('sends the exact legacy add-address body', async () => {
    setSession({ token: 't', userId: 264 });
    let body: unknown;
    server.use(
      http.post(`${API_URL}/addUserAddress`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'ok',
          data: { id: 90, ...(body as object) },
        });
      }),
    );

    await addUserAddress(input);

    expect(body).toEqual({
      user_id: 264,
      address: '1 Example Street',
      state_id: 25,
      fname: 'Test',
      lname: 'User',
      phone: '234,8000000000',
      city: 'Ikeja',
      info: '',
      isDefault: true,
    });
  });

  it('sends the legacy update-address body including the id', async () => {
    setSession({ token: 't', userId: 264 });
    let body: unknown;
    server.use(
      http.post(`${API_URL}/updateUserAddress`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'ok',
          data: { ...(body as object), state: { id: 25, name: 'Lagos' } },
        });
      }),
    );

    await updateUserAddress(88, input);

    expect(body).toEqual({
      id: 88,
      user_id: 264,
      address: '1 Example Street',
      state_id: 25,
      fname: 'Test',
      lname: 'User',
      phone: '234,8000000000',
      city: 'Ikeja',
      info: '',
      isDefault: true,
    });
  });

  it('sends only the id to delete', async () => {
    setSession({ token: 't', userId: 264 });
    let body: unknown;
    server.use(
      http.post(`${API_URL}/deleteUserAddress`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ status: true, message: 'ok' });
      }),
    );

    await deleteUserAddress(88);

    expect(body).toEqual({ id: 88 });
  });

  it('fetches and parses the states list', async () => {
    server.use(getStatesSuccess);

    await expect(fetchStates()).resolves.toEqual([
      { id: 25, name: 'Lagos' },
      { id: 12, name: 'Edo' },
    ]);
  });

  it('coerces string and number isDefault flags to booleans', () => {
    expect(AddressSchema.parse({ id: 1, address: 'a', isDefault: '1' }).isDefault).toBe(
      true,
    );
    expect(AddressSchema.parse({ id: 2, address: 'a', isDefault: 1 }).isDefault).toBe(
      true,
    );
    expect(AddressSchema.parse({ id: 3, address: 'a', isDefault: '0' }).isDefault).toBe(
      false,
    );
    expect(AddressSchema.parse({ id: 4, address: 'a', isDefault: 0 }).isDefault).toBe(
      false,
    );
  });
});
