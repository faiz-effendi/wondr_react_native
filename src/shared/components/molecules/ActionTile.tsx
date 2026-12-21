import { Pressable, StyleSheet, Text, View } from 'react-native';
import WondrIcon from '../atoms/WondrIcon';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import { pressedFeedback } from '../../theme/interaction';

const createStyles = (u: number) => StyleSheet.create({
  tile: { width: 96 * u, alignItems: 'center', gap: 10 * u },
  box: {
    width: 58 * u, height: 58 * u, borderRadius: 20 * u, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  active: { backgroundColor: colors.turquoise, borderColor: colors.turquoise },
  label: { fontFamily: font.demi, fontSize: 14 * u, lineHeight: 18 * u, color: colors.ink, textAlign: 'center' },
  disabled: { opacity: 0.45 },
});

interface ActionTileProps {
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  active: boolean;
  disabled?: boolean;
  /** Overrides the default 96 (scaled) tile width. */
  width?: number;
  onPress: () => void;
}

/** Outlined square action with a label underneath (wondr "Top Up / History" tiles); turquoise when on. */
export default function ActionTile({ icon, label, accessibilityLabel, active, disabled = false, width, onPress }: ActionTileProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, width !== undefined && { width }, disabled && styles.disabled, pressed && pressedFeedback]}
    >
      <View style={[styles.box, active && styles.active]}>
        <WondrIcon name={icon} size={28 * unit} color={active ? colors.ink : colors.tealIcon} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}
