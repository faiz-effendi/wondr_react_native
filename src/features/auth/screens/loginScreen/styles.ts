import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  scroll: { flexGrow: 1 },
  content: { flexGrow: 1, width: '100%', position: 'relative', backgroundColor: colors.white, paddingTop: 364 * u, paddingBottom: 24 * u },
  bottomArtwork: { width: '100%', height: 112.7 * u, position: 'absolute', bottom: 0 },
  dots: { position: 'absolute', top: 273 * u, left: 0, right: 0 },
  help: {
    position: 'absolute', top: 277 * u, right: 14 * u, width: 48 * u, height: 48 * u,
    borderRadius: 24 * u, backgroundColor: '#EFEFEF', alignItems: 'center', justifyContent: 'center',
  },
  // FigCraft 02 Login (360 × 780): logo y 364, shortcuts y 504, Login y 639, version y 710.
  brand: { alignSelf: 'center' },
  shortcuts: { marginHorizontal: 24 * u, marginTop: 84 * u },
  login: {
    marginHorizontal: 20 * u, marginTop: 59 * u, height: 48 * u, borderRadius: 28 * u, backgroundColor: colors.turquoise,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 * u,
  },
  loginLabel: { color: colors.ink, fontFamily: font.demi, fontSize: 14 * u, lineHeight: 18 * u },
  version: {
    marginTop: 23 * u, textAlign: 'center',
    color: colors.muted, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 18 * u,
  },
});

export type Styles = ReturnType<typeof createStyles>;
