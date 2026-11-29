import { onboardingStorage } from './onboarding-storage';

/**
 * In-memory "seen onboarding" flag, hydrated from persistent storage at app
 * start. Stores only a boolean — never account data.
 */

let seen = false;

export function hasSeenOnboarding(): boolean {
  return seen;
}

export async function restoreOnboarding(): Promise<void> {
  try {
    seen = await onboardingStorage.getSeen();
  } catch {
    seen = false;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  seen = true;
  try {
    await onboardingStorage.setSeen();
  } catch {
    // Never block navigation on a persistence failure.
  }
}
