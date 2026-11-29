import { QueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { clearSession, hasSession } from '@/api/identity';
import { queryKeys } from '@/api/query-keys';
import {
  getPendingLoginBanner,
  getPendingLoginEmail,
  getPendingResetEmail,
  getPendingVerificationEmail,
  setPendingLoginBanner,
  setPendingLoginEmail,
  setPendingResetEmail,
  setPendingVerificationEmail,
} from '@/features/auth/verification-flow';
import {
  initialMuted,
  rememberMuted,
  resetSessionMuted,
} from '@/features/runway/session-audio';

import { logout } from '../logout';
import {
  getSessionStatus,
  getUserId,
  isGuest,
  persistSession,
  setGuest,
} from '../session-store';
import { tokenStorage } from '../token-storage';

jest.mock('../token-storage', () => ({
  tokenStorage: {
    getToken: jest.fn(),
    setToken: jest.fn(),
    removeToken: jest.fn(),
    getUserId: jest.fn(),
    setUserId: jest.fn(),
    removeUserId: jest.fn(),
  },
}));

jest.mock('../guest-storage', () => ({
  guestStorage: {
    get: jest.fn().mockResolvedValue(false),
    set: jest.fn(),
    remove: jest.fn(),
  },
}));

const mockRemoveToken = tokenStorage.removeToken as jest.MockedFunction<
  typeof tokenStorage.removeToken
>;
const mockRemoveUserId = tokenStorage.removeUserId as jest.MockedFunction<
  typeof tokenStorage.removeUserId
>;

beforeEach(() => {
  jest.clearAllMocks();
  clearSession();
  setGuest(false);
  resetSessionMuted();
  setPendingVerificationEmail('');
  setPendingLoginEmail('');
  setPendingResetEmail('');
  setPendingLoginBanner('');
  setPendingVerificationEmail('');
});

describe('logout', () => {
  it('clears the stored token and user id', async () => {
    await persistSession({ token: 't', userId: 42 });
    const queryClient = new QueryClient();

    await logout(queryClient);

    expect(mockRemoveToken).toHaveBeenCalled();
    expect(mockRemoveUserId).toHaveBeenCalled();
    expect(hasSession()).toBe(false);
    expect(getUserId()).toBeNull();
    expect(getSessionStatus()).toBe('signedOut');
  });

  it('clears the whole query cache', async () => {
    await persistSession({ token: 't', userId: 42 });
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.currentUser, { id: 42 });
    queryClient.setQueryData(queryKeys.cart, { lines: [{ id: 1 }] });

    await logout(queryClient);

    expect(queryClient.getQueryData(queryKeys.currentUser)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.cart)).toBeUndefined();
  });

  it('resets every in-memory flow store', async () => {
    await persistSession({ token: 't', userId: 42 });
    setPendingVerificationEmail('a@x.com');
    setPendingLoginEmail('b@x.com');
    setPendingResetEmail('c@x.com');
    setPendingLoginBanner('banner');
    rememberMuted(true);
    const queryClient = new QueryClient();

    await logout(queryClient);

    expect(getPendingVerificationEmail()).toBeNull();
    expect(getPendingLoginEmail()).toBeNull();
    expect(getPendingResetEmail()).toBeNull();
    expect(getPendingLoginBanner()).toBeNull();
    expect(initialMuted()).toBe(Platform.OS === 'web'); // reset to the default
  });

  it('a second user logging in sees none of the first user data', async () => {
    await persistSession({ token: 'a', userId: 1 });
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.currentUser, { id: 1, fname: 'Ada' });

    await logout(queryClient);
    await persistSession({ token: 'b', userId: 2 });

    expect(getUserId()).toBe(2);
    expect(queryClient.getQueryData(queryKeys.currentUser)).toBeUndefined();
  });

  it('marks the user as a guest so the signed-out Profile stays reachable', async () => {
    await persistSession({ token: 't', userId: 42 });
    const queryClient = new QueryClient();

    await logout(queryClient);

    expect(isGuest()).toBe(true);
  });
});
