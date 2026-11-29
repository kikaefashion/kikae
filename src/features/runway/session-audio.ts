import { Platform } from 'react-native';

/** Session-scoped mute preference: native starts unmuted, web starts muted. */
let sessionMuted: boolean | null = null;

export function initialMuted(): boolean {
  if (sessionMuted !== null) return sessionMuted;
  return Platform.OS === 'web';
}

export function rememberMuted(muted: boolean): void {
  sessionMuted = muted;
}

export function resetSessionMuted(): void {
  sessionMuted = null;
}
