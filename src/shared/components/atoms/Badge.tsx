import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';

const createStyles = (u: number) => StyleSheet.create({
  badge: { backgroundColor: colors.selected, paddingHorizontal: 12 * u, paddingVertical: 6 * u, borderRadius: 16 * u },
  success: { backgroundColor: colors.successSurface },
  compact: { paddingHorizontal: 12 * u, paddingVertical: 4 * u },
  text: { color: colors.ink, fontFamily: font.bold, fontSize: 12 * u },
  successText: { color: colors.successDark },
  compactText: { fontSize: 10 * u },
});

interface BadgeProps {
  label: string;
  tone?: 'neutral' | 'success';
  size?: 'regular' | 'compact';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

/** Status label. */
export default function Badge({ label, tone = 'neutral', size = 'regular', style, textStyle }: BadgeProps) {
  const { styles } = useScreenStyles(createStyles);
  const success = tone === 'success';
  const compact = size === 'compact';
  return (
    <View style={[styles.badge, success && styles.success, compact && styles.compact, style]}>
      <Text style={[styles.text, success && styles.successText, compact && styles.compactText, textStyle]}>{label}</Text>
    </View>
  );
}
