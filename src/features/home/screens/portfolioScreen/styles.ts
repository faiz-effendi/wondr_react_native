import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u, gap: 24 * u },
  heading: { color: colors.ink, fontFamily: font.bold, fontSize: 20 * u, lineHeight: 25 * u },
  section: { gap: 14 * u },
  bar: { height: 12 * u, flexDirection: 'row', gap: 2 * u, borderRadius: 6 * u, overflow: 'hidden' },
  legend: { gap: 10 * u },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 * u },
  dot: { width: 10 * u, height: 10 * u, borderRadius: 5 * u },
  legendLabel: { flex: 1, color: colors.ink, fontFamily: font.regular, fontSize: 15 * u, lineHeight: 22 * u },
  legendAmount: { color: colors.ink, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 20 * u },
});

export type Styles = ReturnType<typeof createStyles>;
