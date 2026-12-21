import type { IconName } from '@/shared/types';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { IconTile, ListRow } from '@/shared/components';
import { colors } from '@/shared/theme/colors';
import useScreenStyles from '@/shared/hooks/useScreenStyles';

const createStyles = (u: number) => StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingVertical: 19 * u, minHeight: 88 * u,
    paddingHorizontal: 16 * u, borderRadius: 22 * u,
  },
  glow: {
    ...StyleSheet.absoluteFill, borderRadius: 22 * u, borderWidth: 1.5 * u, borderColor: colors.lime,
    backgroundColor: 'rgba(222,241,99,0.22)', shadowColor: colors.lime, shadowOpacity: 0.9, shadowRadius: 12 * u, shadowOffset: { width: 0, height: 0 },
  },
});

interface MenuRowProps {
  icon: IconName;
  iconColor: string;
  title: string;
  description: string;
  onPress: () => void;
  disabled?: boolean;
  highlighted?: boolean;
}

export default function MenuRow({ icon, iconColor, title, description, onPress, disabled = false, highlighted = false }: MenuRowProps) {
  const { styles } = useScreenStyles(createStyles);
  const glow = useRef(new Animated.Value(0)).current;
  const glowDone = useRef(false);

  useEffect(() => {
    if (!highlighted) {
      // The highlight can be switched off mid-animation (the row was tapped): fade out instead of freezing on screen.
      const fadeOut = Animated.timing(glow, { toValue: 0, duration: 200, useNativeDriver: true });
      fadeOut.start();
      return () => fadeOut.stop();
    }
    if (glowDone.current) return;
    const animation = Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.delay(500),
      Animated.timing(glow, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => { if (finished) glowDone.current = true; });
    return () => animation.stop();
  }, [highlighted, glow]);

  return (
    <ListRow
      title={title}
      description={description}
      leading={<IconTile icon={icon} size={46} iconSize={26} radius={16} background={iconColor} />}
      underlay={<Animated.View pointerEvents="none" style={[styles.glow, { opacity: glow }]} />}
      onPress={onPress}
      disabled={disabled}
      style={styles.row}
    />
  );
}
