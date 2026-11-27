import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * The playback gate: true only while the tab is focused, the app is foregrounded
 * and (web) the page is visible. The feed pauses the current player whenever any
 * of these flip false.
 */
export function usePlaybackGate(): {
  focused: boolean;
  appActive: boolean;
  hidden: boolean;
} {
  const focused = useIsFocused();
  const [appActive, setAppActive] = useState(
    AppState.currentState !== 'background',
  );
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppActive(state !== 'background');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onVisibility = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return { focused, appActive, hidden };
}
