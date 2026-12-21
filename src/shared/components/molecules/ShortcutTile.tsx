import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, Text } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import Button from '../atoms/Button';
import IconTile from '../atoms/IconTile';

const createStyles = (u: number) => StyleSheet.create({
  tile: { alignItems: 'center', gap: 5 * u },
  label: { color: colors.ink, fontFamily: font.demi, fontSize: 12 * u, lineHeight: 14.7 * u, textAlign: 'center' },
});

interface ShortcutTileProps {
  icon: IconName;
  label: string;
  /** Tile colour; without it the tile is white with an outline. */
  color?: string;
  iconSize?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

/** Coloured icon tile with a label underneath. */
export default function ShortcutTile({ icon, label, color, iconSize = 26, onPress, accessibilityLabel, style, labelStyle }: ShortcutTileProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <Button label={accessibilityLabel ?? label} onPress={onPress} style={[styles.tile, style]}>
      <IconTile
        icon={icon}
        size={56}
        iconSize={iconSize}
        radius={16}
        background={color ?? colors.white}
        border={color ? undefined : colors.outline}
        style={color ? undefined : { borderWidth: unit }}
      />
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </Button>
  );
}
