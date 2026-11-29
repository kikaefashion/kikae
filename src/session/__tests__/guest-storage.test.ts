import * as SecureStore from 'expo-secure-store';

import { guestStorage } from '../guest-storage';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

describe('guest-storage (native)', () => {
  it('reads, writes and clears the guest flag', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('1');

    await expect(guestStorage.get()).resolves.toBe(true);

    await guestStorage.set();
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'kikae.auth.guest',
      '1',
    );

    await guestStorage.remove();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      'kikae.auth.guest',
    );
  });

  it('returns false when no guest flag is stored', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

    await expect(guestStorage.get()).resolves.toBe(false);
  });
});
