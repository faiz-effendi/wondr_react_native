import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  content: { paddingHorizontal: 24 * u, paddingTop: 12 * u, paddingBottom: 16 * u },
  sectionTitle: { fontFamily: font.bold, fontSize: 20 * u, lineHeight: 25 * u, color: colors.ink, marginTop: 15 * u },
  options: { marginTop: 14 * u, gap: 8 * u },
  footer: { paddingHorizontal: 24 * u, paddingTop: 12 * u, gap: 17 * u, backgroundColor: colors.white },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8 * u },
  noteText: { flex: 1, fontFamily: font.regular, fontSize: 12 * u, lineHeight: 15 * u, color: colors.textSecondary },
});

export type Styles = ReturnType<typeof createStyles>;
