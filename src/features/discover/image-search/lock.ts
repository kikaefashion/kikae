/**
 * A synchronous in-flight lock so a double tap on "Search by photo" sends at
 * most one upload. `tryAcquireLock` reads and sets the flag synchronously, so
 * two calls in the same tick cannot both win.
 */

let locked = false;

export function tryAcquireLock(): boolean {
  if (locked) return false;
  locked = true;
  return true;
}

export function releaseLock(): void {
  locked = false;
}

export function isLocked(): boolean {
  return locked;
}

/** Test-only reset (the flag is module-global). */
export function resetLock(): void {
  locked = false;
}
