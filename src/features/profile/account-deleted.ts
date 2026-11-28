/**
 * In-memory flag shown on the signed-out Profile after a successful account
 * deletion ("Your account has been deleted."). Cleared once read so it never
 * survives a refresh or a fresh mount.
 */
let deleted = false;

export function setAccountDeleted(): void {
  deleted = true;
}

export function consumeAccountDeleted(): boolean {
  const value = deleted;
  deleted = false;
  return value;
}
