import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';

const styles = StyleSheet.create({
  divider: { height: 1, backgroundColor: colors.divider },
});

/** One-point grey line between rows. */
export default function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}
