import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, StyleSheet, Text } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { MciGlyphName } from '../../types';
import WondrIcon from './WondrIcon';

export type PillButtonVariant = 'primary' | 'secondary' | 'danger';

const fills: Record<PillButtonVariant, string> = { primary: colors.turquoise, secondary: colors.white, danger: colors.danger };
const inks: Record<PillButtonVariant, string> = { primary: colors.ink, secondary: colors.ink, danger: colors.white };

const createStyles = (u: number) => StyleSheet.create({
  button: { minHeight: 48 * u, borderRadius: 24 * u, paddingHorizontal: 16 * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 * u },
  secondary: { borderWidth: 1, borderColor: colors.buttonBorder },
  disabled: { backgroundColor: colors.track, borderColor: colors.track },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  label: { fontFamily: font.demi, fontSize: 16 * u, lineHeight: 20 * u },
});

interface PillButtonProps {
  label: string;
  onPress: () => void;
  variant?: PillButtonVariant;
  icon?: MciGlyphName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Full-width pill button of the wondr redesign: primary (turquoise), secondary (outlined) or danger (red). */
export default function PillButton({ label, onPress, variant = 'primary', icon, disabled = false, style }: PillButtonProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const color = disabled ? colors.muted : inks[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: fills[variant] },
        variant === 'secondary' && styles.secondary,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <WondrIcon name={icon} size={20 * unit} color={color} /> : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}
