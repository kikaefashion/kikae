/**
 * In-memory set of references this session already saw succeed via verify.
 * Never persisted — a fresh launch starts empty, so an "already processed"
 * response is only treated as success when THIS session confirmed it.
 */
const confirmedReferences = new Set<string>();

export function markConfirmedReference(reference: string): void {
  confirmedReferences.add(reference);
}

export function isConfirmedReference(reference: string): boolean {
  return confirmedReferences.has(reference);
}
