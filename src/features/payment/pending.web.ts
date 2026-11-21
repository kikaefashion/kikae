import {
  filterExpired,
  parsePendingList,
  removePending,
  serializePendingList,
  upsertPending,
  type PendingEntry,
} from './pending-common';

const PENDING_KEY = 'kikae.payment.pending';

function read(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(PENDING_KEY);
}

function write(value: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PENDING_KEY, value);
}

/** Pending references (localStorage). References only — never tokens/amounts. */
export async function addPendingReference(reference: string): Promise<void> {
  const now = Date.now();
  const entries = upsertPending(parsePendingList(read()), reference, now);
  write(serializePendingList(entries));
}

export async function removePendingReference(reference: string): Promise<void> {
  write(
    serializePendingList(removePending(parsePendingList(read()), reference)),
  );
}

export async function listPendingReferences(): Promise<string[]> {
  const now = Date.now();
  const entries: PendingEntry[] = parsePendingList(read());
  const fresh = filterExpired(entries, now);
  if (fresh.length !== entries.length) {
    write(serializePendingList(fresh));
  }
  return fresh.map((entry) => entry.reference);
}
