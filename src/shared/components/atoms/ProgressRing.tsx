import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';

const TURN_MS = 900;

interface ProgressRingProps {
  /** 0 is empty, 1 is a full circle. */
  progress: Animated.AnimatedInterpolation<number>;
  /** Turns three quarters of a ring instead of showing the progress. */
  spinning?: boolean;
  size: number;
}

/** Ring that fills clockwise from the top. Each side shows a half ring that turns into view. */
export default function ProgressRing({ progress, spinning = false, size }: ProgressRingProps) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!spinning) return;
    const turning = Animated.loop(Animated.timing(spin, { toValue: 1, duration: TURN_MS, easing: Easing.linear, useNativeDriver: true }));
    turning.start();
    return () => {
      turning.stop();
      spin.setValue(0);
    };
  }, [spinning, spin]);

  const half = { width: size / 2, height: size };
  const ring = { width: size, height: size, borderRadius: size / 2, borderWidth: size / 9 };
  const turn = (from: number, to: number) =>
    progress.interpolate({ inputRange: [from, to], outputRange: ['0deg', '180deg'], extrapolate: 'clamp' });

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <View style={[styles.track, ring]} />
      <View style={[styles.side, half, { left: size / 2 }]}>
        <Animated.View style={{ width: size, height: size, left: -size / 2, transform: [{ rotate: spinning ? '180deg' : turn(0, 0.5) }] }}>
          <View style={[styles.side, half, { left: 0 }]}>
            <View style={[styles.fill, ring]} />
          </View>
        </Animated.View>
      </View>
      <View style={[styles.side, half, { left: 0 }]}>
        <Animated.View style={{ width: size, height: size, transform: [{ rotate: spinning ? '90deg' : turn(0.5, 1) }] }}>
          <View style={[styles.side, half, { left: size / 2 }]}>
            <View style={[styles.fill, ring, { left: -size / 2 }]} />
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  side: { position: 'absolute', top: 0, overflow: 'hidden' },
  track: { position: 'absolute', borderColor: colors.divider },
  fill: { borderColor: colors.tealIcon },
});
