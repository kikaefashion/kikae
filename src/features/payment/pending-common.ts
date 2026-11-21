export interface PendingEntry {
  reference: string;
  timestamp: number;
}

/** Pending references expire after 24 hours. */
export const PENDING_EXPIRY_MS = 24 * 60 * 60 * 1000;

function isPendingEntry(value: unknown): value is PendingEntry {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.reference === 'string' && typeof record.timestamp === 'number'
  );
}

/** Parses the persisted list; a corrupt store resolves to `[]` (never throws). */
export function parsePendingList(raw: string | null): PendingEntry[] {
  if (raw === null || raw === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isPendingEntry);
  } catch {
    return [];
  }
}

export function serializePendingList(entries: PendingEntry[]): string {
  return JSON.stringify(entries);
}

export function filterExpired(
  entries: PendingEntry[],
  now: number,
): PendingEntry[] {
  return entries.filter((entry) => now - entry.timestamp < PENDING_EXPIRY_MS);
}

/** Adds (or refreshes) a reference, dropping any expired entries. */
export function upsertPending(
  entries: PendingEntry[],
  reference: string,
  now: number,
): PendingEntry[] {
  const fresh = filterExpired(entries, now).filter(
    (entry) => entry.reference !== reference,
  );
  return [...fresh, { reference, timestamp: now }];
}

export function removePending(
  entries: PendingEntry[],
  reference: string,
): PendingEntry[] {
  return entries.filter((entry) => entry.reference !== reference);
}
