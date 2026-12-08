import { StyleSheet } from 'react-native';
import { colors } from '../../constants/Colors';
import { font } from '../../constants/Fonts';
export const createStyles = (u: number) => StyleSheet.create({
  content: { flexGrow: 1, backgroundColor: colors.white },
  header: { backgroundColor: colors.grey, paddingHorizontal: 24 * u, paddingBottom: 12 * u },
  back: { width: 48 * u, height: 18 * u, justifyContent: 'center', marginLeft: -6 * u },
  title: { fontFamily: font.bold, fontSize: 26 * u, lineHeight: 36 * u, color: colors.ink, marginTop: 24 * u },
  cardWrap: { paddingHorizontal: 24 * u, marginTop: 24 * u },
  info: { marginHorizontal: 24 * u, marginTop: 16 * u, borderWidth: 1, borderColor: colors.divider, borderRadius: 22 * u, paddingHorizontal: 16 * u, backgroundColor: colors.white },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 * u, gap: 12 * u },
  infoLabel: { fontFamily: font.regular, fontSize: 12 * u, color: colors.textSecondary },
  infoValue: { flexShrink: 1, fontFamily: font.demi, fontSize: 13 * u, color: colors.ink, textAlign: 'right' },
  infoValueBlocked: { color: colors.dangerText },
  divider: { height: 1, backgroundColor: colors.divider },
  sectionTitle: { fontFamily: font.bold, fontSize: 20 * u, color: colors.ink, marginTop: 32 * u, paddingHorizontal: 24 * u },
  menu: { marginHorizontal: 24 * u, marginTop: 16 * u, borderWidth: 1, borderColor: colors.divider, borderRadius: 22 * u, backgroundColor: colors.white, overflow: 'hidden' },

  sheetTitle: { fontFamily: font.bold, fontSize: 22 * u, lineHeight: 28 * u, color: colors.ink, textAlign: 'center' },
  sheetText: { fontFamily: font.regular, fontSize: 14 * u, lineHeight: 21 * u, color: colors.textSecondary, textAlign: 'center', marginTop: 8 * u },
  sheetBody: { marginTop: 24 * u, alignItems: 'center' },
  statusIcon: { width: 72 * u, height: 72 * u, borderRadius: 36 * u, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 20 * u },
  successIcon: { backgroundColor: colors.lightTurquoise },
  warningIcon: { backgroundColor: colors.peach },
  actions: { flexDirection: 'row', gap: 12 * u, marginTop: 28 * u },
  action: { flex: 1, minHeight: 48 * u, borderRadius: 28 * u, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.turquoise },
  secondary: { backgroundColor: colors.grey },
  danger: { backgroundColor: colors.danger },
  disabledAction: { opacity: 0.45 },
  actionText: { fontFamily: font.demi, fontSize: 14 * u, color: colors.ink },
  dangerText: { color: colors.white },
  processing: { alignItems: 'center', paddingVertical: 24 * u, gap: 16 * u },
  processingText: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink },
});

export type Styles = ReturnType<typeof createStyles>;
