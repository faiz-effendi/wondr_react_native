import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
export const createStyles = (u: number) => StyleSheet.create({
  content: { flexGrow: 1, backgroundColor: colors.white },
  header: { paddingBottom: 12 * u },
  cardWrap: { paddingHorizontal: 24 * u, marginTop: 24 * u },
  info: { marginHorizontal: 24 * u, marginTop: 16 * u, borderWidth: 1, borderColor: colors.divider, borderRadius: 22 * u, paddingHorizontal: 16 * u, backgroundColor: colors.white },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 * u, gap: 12 * u },
  // InfoRow defaults to 22 line height; these rows have none.
  infoLabel: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: undefined, color: colors.textSecondary },
  infoValue: { flexShrink: 1, fontFamily: font.demi, fontSize: 13 * u, lineHeight: undefined, textAlign: 'right' },
  sectionTitle: { fontFamily: font.bold, fontSize: 20 * u, color: colors.ink, marginTop: 32 * u, paddingHorizontal: 24 * u },
  menu: { marginHorizontal: 24 * u, marginTop: 16 * u, borderWidth: 1, borderColor: colors.divider, borderRadius: 22 * u, backgroundColor: colors.white, overflow: 'hidden' },

  sheetAction: { flex: 1 },
  processing: { alignItems: 'center', paddingVertical: 24 * u, gap: 16 * u },
  processingText: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink },
});

export type Styles = ReturnType<typeof createStyles>;
