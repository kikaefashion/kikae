import { guestStorage } from '../guest-storage.web';

type StorageMock = {
  getItem: jest.Mock;
  setItem: jest.Mock;
  removeItem: jest.Mock;
};

const GUEST_KEY = 'kikae.auth.guest';

const mutableGlobal = globalThis as unknown as { window?: unknown };

let storage: StorageMock;

function installWindow(): void {
  storage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  };
  mutableGlobal.window = { localStorage: storage };
}

function uninstallWindow(): void {
  delete mutableGlobal.window;
}

describe('guest-storage (web)', () => {
  afterEach(uninstallWindow);

  describe('without window (SSR)', () => {
    beforeEach(uninstallWindow);

    it('no-ops and returns false when window is unavailable', async () => {
      await expect(guestStorage.get()).resolves.toBe(false);
      await expect(guestStorage.set()).resolves.toBeUndefined();
      await expect(guestStorage.remove()).resolves.toBeUndefined();
    });
  });

  describe('with localStorage', () => {
    beforeEach(installWindow);

    it('reads, writes and clears the guest flag', async () => {
      storage.getItem.mockReturnValue('1');

      await expect(guestStorage.get()).resolves.toBe(true);
      expect(storage.getItem).toHaveBeenCalledWith(GUEST_KEY);

      await guestStorage.set();
      expect(storage.setItem).toHaveBeenCalledWith(GUEST_KEY, '1');

      await guestStorage.remove();
      expect(storage.removeItem).toHaveBeenCalledWith(GUEST_KEY);
    });

    it('returns false when no guest flag is stored', async () => {
      storage.getItem.mockReturnValue(null);
      await expect(guestStorage.get()).resolves.toBe(false);
    });
  });
});
