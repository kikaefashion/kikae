import { isLocked, releaseLock, resetLock, tryAcquireLock } from '../lock';

describe('image-search in-flight lock', () => {
  beforeEach(() => resetLock());

  it('grants the first acquire and rejects a second (double tap)', () => {
    expect(tryAcquireLock()).toBe(true);
    expect(isLocked()).toBe(true);
    expect(tryAcquireLock()).toBe(false);
  });

  it('releases so a later acquire can win', () => {
    expect(tryAcquireLock()).toBe(true);
    releaseLock();
    expect(isLocked()).toBe(false);
    expect(tryAcquireLock()).toBe(true);
  });
});
