import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True when the OS reduced-motion setting is on. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(value);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return reduced;
}
