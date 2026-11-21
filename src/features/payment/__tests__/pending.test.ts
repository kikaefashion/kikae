import * as SecureStore from 'expo-secure-store';

import {
  addPendingReference,
  listPendingReferences,
  removePendingReference,
} from '../pending';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

describe('pending (native SecureStore)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
  });

  it('adds, lists and removes references (references only)', async () => {
    await addPendingReference('TX-1');
    const written = (SecureStore.setItemAsync as jest.Mock).mock.calls[0][1];
    expect(JSON.parse(written)).toEqual([
      { reference: 'TX-1', timestamp: expect.any(Number) },
    ]);

    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(written);
    await expect(listPendingReferences()).resolves.toEqual(['TX-1']);

    await removePendingReference('TX-1');
    const removed = (SecureStore.setItemAsync as jest.Mock).mock.calls[1][1];
    expect(JSON.parse(removed)).toEqual([]);
  });
});
