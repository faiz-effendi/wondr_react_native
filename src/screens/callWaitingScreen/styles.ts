import { StyleSheet } from 'react-native';
import { colors } from '../../constants/Colors';
import { font } from '../../constants/Fonts';

export const createStyles = (u: number) => StyleSheet.create({
  screen: { backgroundColor: colors.white },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 * u },
  title: { fontFamily: font.bold, fontSize: 24 * u, lineHeight: 32 * u, color: colors.ink, textAlign: 'center' },
  subtitle: { fontFamily: font.regular, fontSize: 15 * u, lineHeight: 22 * u, color: colors.textSecondary, textAlign: 'center', marginTop: 10 * u },
  error: { fontFamily: font.regular, fontSize: 13 * u, lineHeight: 19 * u, color: colors.dangerText, textAlign: 'center', marginTop: 10 * u },
  cancel: { marginTop: 32 * u, paddingHorizontal: 20 * u, paddingVertical: 10 * u },
  cancelText: { fontFamily: font.demi, fontSize: 15 * u, color: colors.dangerText },
  disabled: { opacity: 0.45 },
  back: { marginTop: 32 * u, minWidth: 180 * u, minHeight: 48 * u, borderRadius: 28 * u, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.turquoise },
  backText: { fontFamily: font.demi, fontSize: 14 * u, color: colors.ink },
});

export type Styles = ReturnType<typeof createStyles>;
