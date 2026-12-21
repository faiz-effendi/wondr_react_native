import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import type { IconName } from '../../types';
import WondrIcon from './WondrIcon';

const createStyles = () => StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});

interface IconTileProps {
  icon: IconName;
  /** Box size in design units. */
  size?: number;
  iconSize?: number;
  radius?: number;
  background?: string;
  /** Border colour; adds a border of width 1. */
  border?: string;
  iconColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** Rounded coloured box with one centred icon. */
export default function IconTile({ icon, size = 44, iconSize = 24, radius = 14, background, border, iconColor = colors.ink, style }: IconTileProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <View style={[
      styles.tile,
      { width: size * unit, height: size * unit, borderRadius: radius * unit, backgroundColor: background },
      border !== undefined && { borderWidth: 1, borderColor: border },
      style,
    ]}>
      <WondrIcon name={icon} size={iconSize * unit} color={iconColor} />
    </View>
  );
}
