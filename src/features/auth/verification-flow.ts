/**
 * In-memory navigation state for the auth flows. The email is the only value
 * carried between screens (never in the URL, `localStorage`, or logs). A
 * refresh clears it, which returns the user to the start of that flow. OTPs
 * and passwords are never stored here.
 */

let pendingVerificationEmail: string | null = null;
let pendingLoginEmail: string | null = null;

export function setPendingVerificationEmail(email: string): void {
  pendingVerificationEmail = email;
}

export function getPendingVerificationEmail(): string | null {
  return pendingVerificationEmail;
}

export function clearPendingVerificationEmail(): void {
  pendingVerificationEmail = null;
}

export function setPendingLoginEmail(email: string): void {
  pendingLoginEmail = email;
}

export function getPendingLoginEmail(): string | null {
  return pendingLoginEmail;
}

export function clearPendingLoginEmail(): void {
  pendingLoginEmail = null;
}
