import type { ViewProps } from 'react-native';
import { StyleSheet, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import type { Radius } from '../../theme/radius';
import { radius as radii } from '../../theme/radius';

const createStyles = () => StyleSheet.create({
  card: { backgroundColor: colors.white },
});

interface CardProps extends ViewProps {
  radius?: Radius;
  borderColor?: string;
  /** Hairline border instead of width 1. */
  hairline?: boolean;
}

/** White bordered surface. Padding and gap come from `style`. */
export default function Card({ radius = 'card', borderColor = colors.outline, hairline = false, style, ...viewProps }: CardProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <View
      {...viewProps}
      style={[styles.card, { borderRadius: radii[radius] * unit, borderWidth: hairline ? StyleSheet.hairlineWidth : 1, borderColor }, style]}
    />
  );
}
