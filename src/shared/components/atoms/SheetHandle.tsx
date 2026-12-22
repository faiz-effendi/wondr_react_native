import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';

const createStyles = (u: number) => StyleSheet.create({
  handle: { alignSelf: 'center', width: 40 * u, height: 4 * u, borderRadius: 2 * u, backgroundColor: colors.line },
});

/** Short grey bar at the top of a bottom sheet. */
export default function SheetHandle({ style }: { style?: StyleProp<ViewStyle> }) {
  const { styles } = useScreenStyles(createStyles);
  return <View style={[styles.handle, style]} />;
}
