import {
  PENDING_EXPIRY_MS,
  filterExpired,
  parsePendingList,
  removePending,
  serializePendingList,
  upsertPending,
} from '../pending-common';

describe('pending-common', () => {
  it('upserts and removes references', () => {
    const now = 1000;
    const entries = upsertPending([], 'TX-1', now);
    expect(entries).toEqual([{ reference: 'TX-1', timestamp: now }]);
    expect(upsertPending(entries, 'TX-1', now + 1)).toEqual([
      { reference: 'TX-1', timestamp: now + 1 },
    ]);
    expect(removePending(entries, 'TX-1')).toEqual([]);
  });

  it('drops entries older than 24 hours', () => {
    const now = Date.now();
    const entries = [
      { reference: 'old', timestamp: now - PENDING_EXPIRY_MS - 1 },
      { reference: 'fresh', timestamp: now },
    ];
    expect(filterExpired(entries, now)).toEqual([
      { reference: 'fresh', timestamp: now },
    ]);
  });

  it('parses a corrupt store to []', () => {
    expect(parsePendingList('not json')).toEqual([]);
    expect(parsePendingList('{"a":1}')).toEqual([]);
    expect(parsePendingList(null)).toEqual([]);
    expect(
      parsePendingList('[{"reference":"TX-1","timestamp":1},{"bad":true}]'),
    ).toEqual([{ reference: 'TX-1', timestamp: 1 }]);
  });

  it('round-trips serialization', () => {
    const entries = [{ reference: 'TX-1', timestamp: 123 }];
    expect(parsePendingList(serializePendingList(entries))).toEqual(entries);
  });
});
