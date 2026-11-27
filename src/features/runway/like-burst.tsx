import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

import { Icon } from '@/components/ui/icon';

/** Short heart animation shown on double-tap (native driver, no new package). */
export function LikeBurst({ trigger }: { trigger: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (trigger === 0) return;
    opacity.setValue(1);
    scale.setValue(0.6);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1.6,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [trigger, opacity, scale]);

  if (trigger === 0) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', opacity, transform: [{ scale }] }}
    >
      <Icon name="heart" size={32} color="on-scrim" aria-hidden />
    </Animated.View>
  );
}
