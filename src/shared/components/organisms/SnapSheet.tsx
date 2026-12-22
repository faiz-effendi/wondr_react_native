import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { GestureResponderEvent, PanResponderGestureState } from 'react-native';
import { Animated, Easing, Keyboard, PanResponder, StyleSheet, View } from 'react-native';
import useLatestRef from '../../hooks/useLatestRef';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import SheetHandle from '../atoms/SheetHandle';

/** A flick counts as this much more movement (ms at the speed of release). */
const FLICK_MS = 120;

const createStyles = (u: number) => StyleSheet.create({
  sheet: {
    position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: colors.white,
    borderTopLeftRadius: 24 * u, borderTopRightRadius: 24 * u, boxShadow: `0 ${-2 * u}px ${12 * u}px rgba(17, 17, 17, 0.15)`,
  },
  header: { paddingHorizontal: 24 * u, paddingTop: 12 * u },
  handle: { marginBottom: 16 * u },
  body: { flex: 1 },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});

interface SnapSheetProps {
  /** Heights the sheet can rest at, from low to high. */
  heights: number[];
  /** Index in `heights` where it rests now. */
  level: number;
  onLevelChange: (level: number) => void;
  /** Extra height under the sheet, to keep it above the keyboard. */
  lift?: number;
  /** Top part. The sheet can always be dragged by it. */
  header: ReactNode;
  /** Sits on top of the sheet and moves with it. */
  floating?: ReactNode;
  /** The rest. At the highest level it can scroll, so there it does not drag the sheet. */
  children?: ReactNode;
}

const nearestLevel = (heights: number[], height: number) =>
  heights.reduce((best, value, index) => (Math.abs(value - height) < Math.abs((heights[best] ?? 0) - height) ? index : best), 0);

/** Bottom sheet that is part of the screen: it is dragged between fixed heights, and what is behind it stays usable. */
export default function SnapSheet({ heights, level, onLevelChange, lift = 0, header, floating, children }: SnapSheetProps) {
  const { styles } = useScreenStyles(createStyles);
  const lowest = heights[0] ?? 0;
  const highest = heights[heights.length - 1] ?? 0;
  const target = (heights[level] ?? highest) + lift;
  const height = useRef(new Animated.Value(lowest)).current;
  const [raised] = useState(() => ({ transform: [{ translateY: Animated.multiply(height, -1) }] }));
  const dragStart = useRef(target);

  function moveTo(value: number) {
    Animated.timing(height, { toValue: value, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }

  useEffect(() => moveTo(target), [target]);

  const drag = useLatestRef({
    start() {
      dragStart.current = target;
      // Picked up while it was still moving.
      height.stopAnimation(value => { dragStart.current = value; });
      Keyboard.dismiss();
    },
    move(_event: GestureResponderEvent, { dy }: PanResponderGestureState) {
      height.setValue(Math.min(highest + lift, Math.max(lowest, dragStart.current - dy)));
    },
    end(_event: GestureResponderEvent, { dy, vy }: PanResponderGestureState) {
      const next = nearestLevel(heights, dragStart.current - dy - vy * FLICK_MS);
      if (next === level) moveTo(target);
      else onLevelChange(next);
    },
  });

  // Taps go to what is on the sheet: only a vertical movement is a drag.
  const [{ panHandlers }] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx),
    onPanResponderGrant: () => drag.current.start(),
    onPanResponderMove: (event, gesture) => drag.current.move(event, gesture),
    onPanResponderRelease: (event, gesture) => drag.current.end(event, gesture),
    onPanResponderTerminate: (event, gesture) => drag.current.end(event, gesture),
  }));

  return (
    <>
      <Animated.View pointerEvents="box-none" style={[styles.floating, raised]}>{floating}</Animated.View>
      <Animated.View style={[styles.sheet, { height: highest }, raised]}>
        <View {...panHandlers} style={styles.header}>
          <SheetHandle style={styles.handle} />
          {header}
        </View>
        <View {...(level < heights.length - 1 ? panHandlers : undefined)} style={styles.body}>{children}</View>
      </Animated.View>
    </>
  );
}
