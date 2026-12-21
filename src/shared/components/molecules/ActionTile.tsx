import { Pressable, StyleSheet, Text } from 'react-native';
import IconTile from '../atoms/IconTile';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import { pressedFeedback } from '../../theme/interaction';

const createStyles = (u: number) => StyleSheet.create({
  tile: { width: 96 * u, alignItems: 'center', gap: 10 * u },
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
  const { styles } = useScreenStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, width !== undefined && { width }, disabled && styles.disabled, pressed && pressedFeedback]}
    >
      <IconTile
        icon={icon}
        size={58}
        iconSize={28}
        radius={20}
        background={active ? colors.turquoise : colors.white}
        border={active ? colors.turquoise : colors.outline}
        iconColor={active ? colors.ink : colors.tealIcon}
      />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}
