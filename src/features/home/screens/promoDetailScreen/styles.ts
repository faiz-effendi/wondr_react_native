import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u, paddingBottom: 24 * u },
  banner: { alignSelf: 'center' },
  title: { color: colors.ink, fontFamily: font.bold, fontSize: 24 * u, lineHeight: 32 * u, marginTop: 24 * u },
  period: { flexDirection: 'row', alignItems: 'center', gap: 8 * u, marginTop: 12 * u },
  periodText: { flex: 1, color: colors.textSecondary, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 21 * u },
  heading: { color: colors.ink, fontFamily: font.bold, fontSize: 16 * u, lineHeight: 20 * u, marginTop: 28 * u },
  body: { color: colors.ink, fontFamily: font.regular, fontSize: 15 * u, lineHeight: 22 * u, marginTop: 8 * u },
  terms: { marginTop: 8 * u, gap: 6 * u },
  term: { flexDirection: 'row', gap: 6 * u },
  termNumber: { width: 18 * u, color: colors.textSecondary, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 21 * u },
  termText: { flex: 1, color: colors.textSecondary, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 21 * u },
  footer: { paddingHorizontal: 24 * u, paddingTop: 12 * u, backgroundColor: colors.white },
});

export type Styles = ReturnType<typeof createStyles>;
