import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import useLatestRef from '../../hooks/useLatestRef';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { MciGlyphName } from '../../types';
import { finishesSwipe, swipeProgress } from '../../utils/swipe';
import WondrIcon from '../atoms/WondrIcon';

const HINT_EVERY_MS = 3000;
const TAP_AGAIN_MS = 3000;
const ARRIVE_MS = 450;
const RETURN_MS = 300;

/** Size and place of the handle, in design units. */
const HANDLE = 48;
const INSET = 4;

const createStyles = (u: number) => StyleSheet.create({
  track: { height: (HANDLE + 2 * INSET) * u, borderRadius: 28 * u, justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.track },
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 28 * u },
  border: { borderWidth: 1, borderColor: colors.outline },
  filled: { borderWidth: 1, borderColor: colors.tealIcon, backgroundColor: colors.lightTurquoise },
  // Both sides leave the same room, so the text stays in the middle of the track.
  label: { position: 'absolute', left: 56 * u, right: 56 * u, textAlign: 'center', fontFamily: font.demi, fontSize: 16 * u, lineHeight: 20 * u, color: colors.ink },
  labelDisabled: { color: colors.textSecondary },
  handle: { position: 'absolute', left: INSET * u, top: INSET * u },
  knob: { width: HANDLE * u, height: HANDLE * u, borderRadius: (HANDLE / 2) * u, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.turquoise },
  knobDisabled: { backgroundColor: colors.outline },
  knobFilled: { backgroundColor: colors.tealIcon },
  target: { position: 'absolute', right: 16 * u },
});

/** One push to the right and back. */
const push = (value: Animated.Value, distance: number, inputRange: number[]) =>
  value.interpolate({ inputRange: [0, ...inputRange, 1], outputRange: [0, 0, 0.7, 1, 0.7, 0, 0].map(part => part * distance) });

interface SwipeButtonProps {
  label: string;
  /** Says what is still missing. */
  disabledLabel: string;
  /** After one tap: a second one does the same as swiping. */
  tapAgainLabel: string;
  /** While the handle is at the end. */
  pendingLabel: string;
  /** Where the handle goes. */
  icon: MciGlyphName;
  disabled?: boolean;
  /** Keeps the handle at the end. It goes back once this turns false. */
  completed: boolean;
  /** Called once per swipe, after the handle has reached the end. */
  onComplete: () => void;
}

/** Button that is swiped to the right (FigCraft Redesain/Tombol geser A): grey at the start, greener on the way. Two taps work too. */
export default function SwipeButton({
  label, disabledLabel, tapAgainLabel, pendingLabel, icon, disabled = false, completed, onComplete,
}: SwipeButtonProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [travel, setTravel] = useState(0);
  // Dragged, or on its way to the end.
  const [moving, setMoving] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [tapped, setTapped] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const hint = useRef(new Animated.Value(0)).current;
  const nudge = useRef(new Animated.Value(0)).current;
  const arrival = useRef(new Animated.Value(0)).current;
  const dragStart = useRef(0);
  // Set at once, unlike the state: one swipe may report the end more than once.
  const locked = useRef(false);
  const latestOnComplete = useLatestRef(onComplete);
  const ready = !disabled && !arrived && !completed;

  function slide(toValue: number, duration: number, onEnd?: () => void) {
    Animated.timing(progress, { toValue, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true })
      .start(({ finished }) => { if (finished) onEnd?.(); });
  }

  function arrive() {
    if (locked.current) return;
    locked.current = true;
    setMoving(false);
    setArrived(true);
    progress.setValue(1);
    arrival.setValue(0);
    Animated.timing(arrival, { toValue: 1, duration: ARRIVE_MS, easing: Easing.linear, useNativeDriver: true })
      .start(({ finished }) => { if (finished) latestOnComplete.current(); });
  }

  function slideToEnd(from: number) {
    setTapped(false);
    setMoving(true);
    slide(1, 120 + 400 * (1 - from), arrive);
  }

  function onPress() {
    if (!ready || moving) return;
    if (tapped) {
      slideToEnd(0);
      return;
    }
    setTapped(true);
    nudge.setValue(0);
    Animated.timing(nudge, { toValue: 1, duration: 450, easing: Easing.linear, useNativeDriver: true }).start();
  }

  useEffect(() => {
    if (completed) return;
    locked.current = false;
    setArrived(false);
    slide(0, RETURN_MS);
  }, [completed]);

  // Leaving the screen on the way: nothing starts any more.
  useEffect(() => () => {
    progress.stopAnimation();
    arrival.stopAnimation();
  }, [progress, arrival]);

  useEffect(() => {
    if (!tapped) return undefined;
    const timer = setTimeout(() => setTapped(false), TAP_AGAIN_MS);
    return () => clearTimeout(timer);
  }, [tapped]);

  const hinting = ready && !moving && !tapped;
  useEffect(() => {
    if (!hinting) return undefined;
    let active = true;
    const loop = Animated.loop(Animated.timing(hint, { toValue: 1, duration: HINT_EVERY_MS, easing: Easing.linear, useNativeDriver: true }));
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then(reduced => { if (active && !reduced) loop.start(); });
    return () => {
      active = false;
      loop.stop();
      hint.setValue(0);
    };
  }, [hinting, hint]);

  const pan = usePanGesture({
    enabled: ready,
    hitSlop: 8 * unit,
    activeOffsetX: [-4, 4],
    onActivate() {
      setTapped(false);
      setMoving(true);
      dragStart.current = 0;
      // Picked up while it was still going back.
      progress.stopAnimation(value => { dragStart.current = value; });
    },
    onUpdate({ translationX }) {
      if (locked.current) return;
      const next = swipeProgress(dragStart.current, translationX, travel);
      progress.setValue(next);
      if (next === 1) arrive();
    },
    onDeactivate({ translationX }) {
      if (locked.current) return;
      const last = swipeProgress(dragStart.current, translationX, travel);
      if (finishesSwipe(last)) {
        slideToEnd(last);
      } else {
        setMoving(false);
        slide(0, RETURN_MS);
      }
    },
  });

  const translateX = Animated.add(
    Animated.multiply(progress, travel),
    Animated.add(push(hint, 10 * unit, [0.23, 0.28, 0.32, 0.36, 0.41]), push(nudge, 30 * unit, [0.01, 0.25, 0.5, 0.75, 0.99])),
  );
  const scale = arrival.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.08, 1] });
  const arrowOpacity = progress.interpolate({ inputRange: [0, 0.78, 0.94, 1], outputRange: [1, 1, 0, 0] });
  const labelOpacity = progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] });
  const ring = arrival.interpolate({
    inputRange: [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1],
    outputRange: ['0deg', '12deg', '-10deg', '8deg', '-6deg', '3deg', '0deg'],
  });
  const text = disabled ? disabledLabel : tapped ? tapAgainLabel : label;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={arrived ? pendingLabel : text}
      accessibilityState={{ disabled, busy: arrived }}
      // A screen reader already asks for a double tap: that is enough.
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => { if (ready && !moving) slideToEnd(0); }}
      disabled={disabled}
      onPress={onPress}
      onLayout={({ nativeEvent }) => setTravel(nativeEvent.layout.width - (HANDLE + 2 * INSET) * unit)}
      style={styles.track}
    >
      {disabled ? null : (
        <>
          <View style={[styles.layer, styles.border]} />
          <Animated.View style={[styles.layer, styles.filled, { opacity: progress }]} />
        </>
      )}
      {arrived ? (
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.label}>{pendingLabel}</Text>
      ) : (
        <Animated.Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, disabled && styles.labelDisabled, { opacity: labelOpacity }]}>{text}</Animated.Text>
      )}
      <Animated.View style={[styles.handle, { transform: [{ translateX }, { scale }] }]}>
        <GestureDetector gesture={pan}>
          <View collapsable={false} style={[styles.knob, disabled && styles.knobDisabled]}>
            {disabled ? null : <Animated.View style={[styles.layer, styles.knobFilled, { opacity: progress }]} />}
            <Animated.View style={{ opacity: arrowOpacity }}>
              <WondrIcon name="arrow-right" size={24 * unit} color={disabled ? colors.white : colors.ink} />
            </Animated.View>
          </View>
        </GestureDetector>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.target, { transform: [{ rotate: ring }] }]}>
        <WondrIcon name={icon} size={24 * unit} color={disabled ? colors.muted : colors.ink} />
      </Animated.View>
    </Pressable>
  );
}
