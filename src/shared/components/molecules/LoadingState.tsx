import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';

export const createFeedbackStyles = (u: number) => StyleSheet.create({
  feedback: { paddingVertical: 18 * u, gap: 12 * u },
  message: { color: colors.textSecondary, fontFamily: font.regular, textAlign: 'center', fontSize: 14 * u, lineHeight: 20 * u },
});

/** Spinner with a short label, announced politely. */
export default function LoadingState({ label }: { label: string }) {
  const { styles } = useScreenStyles(createFeedbackStyles);
  return (
    <View style={styles.feedback} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.tealIcon} />
      <Text style={styles.message}>{label}</Text>
    </View>
  );
}
