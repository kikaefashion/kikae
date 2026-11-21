import * as SecureStore from 'expo-secure-store';

import {
  filterExpired,
  parsePendingList,
  removePending,
  serializePendingList,
  upsertPending,
  type PendingEntry,
} from './pending-common';

const PENDING_KEY = 'kikae.payment.pending';

/** Pending references (SecureStore). References only — never tokens/amounts. */
export async function addPendingReference(reference: string): Promise<void> {
  const now = Date.now();
  const entries = upsertPending(
    parsePendingList(await SecureStore.getItemAsync(PENDING_KEY)),
    reference,
    now,
  );
  await SecureStore.setItemAsync(PENDING_KEY, serializePendingList(entries));
}

export async function removePendingReference(reference: string): Promise<void> {
  const entries = removePending(
    parsePendingList(await SecureStore.getItemAsync(PENDING_KEY)),
    reference,
  );
  await SecureStore.setItemAsync(PENDING_KEY, serializePendingList(entries));
}

export async function listPendingReferences(): Promise<string[]> {
  const now = Date.now();
  const entries: PendingEntry[] = parsePendingList(
    await SecureStore.getItemAsync(PENDING_KEY),
  );
  const fresh = filterExpired(entries, now);
  if (fresh.length !== entries.length) {
    await SecureStore.setItemAsync(PENDING_KEY, serializePendingList(fresh));
  }
  return fresh.map((entry) => entry.reference);
}
