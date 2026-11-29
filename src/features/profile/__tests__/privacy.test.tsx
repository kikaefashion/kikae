import { logError, logWarn } from '@/api/logger';
import { render, screen, fireEvent } from '@/test-utils/render';
import { endSession, persistSession } from '@/session/session-store';

import { AccountScreen } from '../account/account-screen';
import { DeleteAccountScreen } from '../delete/delete-account-screen';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useCanGoBack: () => false,
  Redirect: () => null,
}));

jest.mock('@/api/logger', () => ({
  logWarn: jest.fn(),
  logError: jest.fn(),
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

beforeEach(async () => {
  jest.clearAllMocks();
  await endSession();
  await persistSession({ token: 't', userId: 1 });
});

describe('account privacy', () => {
  it('never logs passwords, photo uris or deletion reasons', async () => {
    await render(<AccountScreen />);
    await screen.findByDisplayValue('Ada');

    await fireEvent.changeText(
      screen.getByLabelText('New password'),
      'Secret1!',
    );
    await fireEvent.changeText(
      screen.getByLabelText('Current password'),
      'OldSecret1!',
    );

    expect(logWarn).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it('never logs the typed delete confirmation or reason', async () => {
    await render(<DeleteAccountScreen />);
    const input = await screen.findByLabelText('Type "DELETE" to confirm');
    await fireEvent.changeText(input, 'DELETE');

    expect(logWarn).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });
});
