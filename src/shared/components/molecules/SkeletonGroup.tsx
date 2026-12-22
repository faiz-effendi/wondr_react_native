import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Animated, Easing } from 'react-native';

const PULSE_MS = 700;

interface SkeletonGroupProps {
  /** What is loading, for screen readers. */
  label: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** Skeleton blocks that pulse together while content loads, announced politely as one element. */
export default function SkeletonGroup({ label, style, children }: SkeletonGroupProps) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const fadeTo = (toValue: number) =>
      Animated.timing(opacity, { toValue, duration: PULSE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const pulse = Animated.loop(Animated.sequence([fadeTo(0.45), fadeTo(1)]));
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityLiveRegion="polite"
      style={[style, { opacity }]}
    >
      {children}
    </Animated.View>
  );
}
