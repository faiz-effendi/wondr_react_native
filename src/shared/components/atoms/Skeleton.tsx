import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import type { Radius } from '../../theme/radius';
import { radius as radii } from '../../theme/radius';

const createStyles = () => StyleSheet.create({
  block: { backgroundColor: colors.divider },
});

interface SkeletonProps {
  /** A number is a size at the 360-wide design, like `height`. */
  width?: DimensionValue;
  height: number;
  radius?: Radius;
  style?: StyleProp<ViewStyle>;
}

/** Grey block in the place of a text or image that is still loading. Put the blocks in a SkeletonGroup. */
export default function Skeleton({ width = '100%', height, radius = 'tile', style }: SkeletonProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const size = {
    width: typeof width === 'number' ? width * unit : width,
    height: height * unit,
    borderRadius: radii[radius] * unit,
  };
  return <View style={[styles.block, size, style]} />;
}
