import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

const createStyles = (u: number) => StyleSheet.create({
  card: { borderRadius: 16 * u, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.white, padding: 16 * u, gap: 12 * u },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 * u },
  label: { fontFamily: font.regular, fontSize: 15 * u, lineHeight: 22 * u, color: colors.muted },
  value: { flexShrink: 1, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 22 * u, color: colors.ink, textAlign: 'right' },
});

export type InfoTone = 'default' | 'success' | 'danger';
const toneColors: Record<InfoTone, string> = { default: colors.ink, success: colors.success, danger: colors.dangerText };

interface InfoCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function InfoCard({ children, style }: InfoCardProps) {
  const { styles } = useScreenStyles(createStyles);
  return <View style={[styles.card, style]}>{children}</View>;
}

interface InfoRowProps {
  label: string;
  value: string;
  tone?: InfoTone;
  selectable?: boolean;
}

export function InfoRow({ label, value, tone = 'default', selectable = false }: InfoRowProps) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={styles.row} accessible={!selectable} accessibilityLabel={selectable ? undefined : `${label}: ${value}`}>
      <Text style={styles.label}>{label}</Text>
      <Text selectable={selectable} style={[styles.value, { color: toneColors[tone] }]}>{value}</Text>
    </View>
  );
}
