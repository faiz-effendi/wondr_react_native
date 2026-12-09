import type { IconName } from '@/shared/types';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Button from '@/shared/components/Button';
import WondrIcon from '@/shared/components/WondrIcon';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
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
  disabled: { opacity: 0.45 },
  icon: { width: 46 * u, height: 46 * u, borderRadius: 16 * u, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 5 * u },
  title: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink },
  description: { fontFamily: font.regular, fontSize: 12 * u, color: colors.textSecondary },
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
  const { unit, styles } = useScreenStyles(createStyles);
  const glow = useRef(new Animated.Value(0)).current;
  const glowDone = useRef(false);

  useEffect(() => {
    if (!highlighted || glowDone.current) return;
    const animation = Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.delay(500),
      Animated.timing(glow, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => { if (finished) glowDone.current = true; });
    return () => animation.stop();
  }, [highlighted, glow]);

  return (
    <Button label={title} onPress={disabled ? undefined : onPress} style={[styles.row, disabled && styles.disabled]}>
      <Animated.View pointerEvents="none" style={[styles.glow, { opacity: glow }]} />
      <View style={[styles.icon, { backgroundColor: iconColor }]}><WondrIcon name={icon} size={26 * unit} /></View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <WondrIcon name="chevron-right" size={24 * unit} />
    </Button>
  );
}
