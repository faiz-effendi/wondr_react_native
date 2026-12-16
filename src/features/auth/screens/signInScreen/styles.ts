import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  keyboard: { flex: 1 },
  content: { paddingHorizontal: 24 * u, paddingTop: 24 * u },
  fields: { gap: 24 * u },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6 * u, marginTop: 12 * u, paddingHorizontal: 2 * u },
  errorText: { flex: 1, color: colors.dangerText, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u },
  primary: { marginTop: 24 * u },
  secondary: { marginTop: 12 * u },
  help: { width: 40 * u, height: 40 * u, borderRadius: 20 * u, backgroundColor: colors.grey, alignItems: 'center', justifyContent: 'center' },
  hint: {
    flexDirection: 'row', alignItems: 'center', gap: 12 * u, padding: 14 * u, borderRadius: 20 * u,
    borderWidth: 1, borderColor: colors.heroBorder, backgroundColor: colors.selected,
  },
  iconTile: { width: 44 * u, height: 44 * u, borderRadius: 14 * u, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lighterTurquoise },
  hintText: { flex: 1, color: colors.ink, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 20 * u },
  footer: { paddingHorizontal: 24 * u, paddingTop: 12 * u, gap: 12 * u, backgroundColor: colors.white },
});

export type Styles = ReturnType<typeof createStyles>;
