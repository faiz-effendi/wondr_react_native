import { StyleSheet, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import AppText from './AppText';

const createStyles = (u: number) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 * u },
  dot: { width: 8 * u, height: 8 * u, borderRadius: 4 * u },
});

/** Coloured dot with its status in words. Lighter than a Badge, for lists where the title matters more. */
export default function StatusDot({ color, label }: { color: string; label: string }) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="caption" color={colors.textSecondary}>{label}</AppText>
    </View>
  );
}
