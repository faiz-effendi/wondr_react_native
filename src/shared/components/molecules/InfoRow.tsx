import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';

const createStyles = (u: number) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 * u },
  label: { fontFamily: font.regular, fontSize: 15 * u, lineHeight: 22 * u, color: colors.muted },
  value: { flexShrink: 1, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 22 * u, color: colors.ink, textAlign: 'right' },
});

export type InfoTone = 'default' | 'success' | 'danger';
const toneColors: Record<InfoTone, string> = { default: colors.ink, success: colors.success, danger: colors.dangerText };

interface InfoRowProps {
  label: string;
  value: string;
  tone?: InfoTone;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  valueStyle?: StyleProp<TextStyle>;
}

/** Label on the left, value on the right. */
export default function InfoRow({ label, value, tone = 'default', style, labelStyle, valueStyle }: InfoRowProps) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={[styles.row, style]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.label, labelStyle]}>{label}</Text>
      <Text style={[styles.value, valueStyle, { color: toneColors[tone] }]}>{value}</Text>
    </View>
  );
}
