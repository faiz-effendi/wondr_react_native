import type { ComponentRef, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Keyboard, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/Colors';
import useScreenStyles from '../../hooks/useScreenStyles';

const isIos = Platform.OS === 'ios';

const createStyles = (u: number) => StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17,17,17,0.5)' },
  sheet: {
    width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: colors.white,
    borderTopLeftRadius: 28 * u, borderTopRightRadius: 28 * u, paddingHorizontal: 24 * u, paddingTop: 12 * u,
  },
  handle: { alignSelf: 'center', width: 40 * u, height: 4 * u, borderRadius: 2 * u, backgroundColor: colors.line, marginBottom: 20 * u },
});

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  dismissable?: boolean;
  children?: ReactNode;
}

export default function BottomSheetModal({ visible, onClose, dismissable = true, children }: BottomSheetModalProps) {
  const { styles, unit } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const close = dismissable ? onClose : undefined;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      return;
    }
    Keyboard.dismiss();
    Animated.timing(progress, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true })
      .start(({ finished }) => { if (finished) setMounted(false); });
  }, [visible, progress]);

  useEffect(() => {
    if (!mounted) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const showEvent = isIos ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = isIos ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, event => {
      const keyboardTop = event.endCoordinates.screenY;
      // Android may already resize the window, so measure what is really covered.
      timer = setTimeout(() => {
        rootRef.current?.measureInWindow((x, y, width, height) => {
          const bottom = y + height;
          const screenBottom = Dimensions.get('screen').height;
          setKeyboardOverlap(Math.max(0, Math.min(bottom, screenBottom) - keyboardTop));
        });
      }, isIos ? 0 : 80);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      clearTimeout(timer);
      setKeyboardOverlap(0);
    });
    return () => { clearTimeout(timer); show.remove(); hide.remove(); };
  }, [mounted]);

  const bottomPadding = keyboardOverlap > 0 ? keyboardOverlap + 16 * unit : insets.bottom + 24 * unit;

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <View ref={rootRef} collapsable={false} style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        </Animated.View>
        <Animated.View style={[styles.sheet, {
          paddingBottom: bottomPadding,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [420 * unit, 0] }) }],
        }]}>
          <View style={styles.handle} />
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}
