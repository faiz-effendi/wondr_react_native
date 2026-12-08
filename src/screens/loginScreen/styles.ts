import { Platform, StyleSheet } from 'react-native';
import { colors } from '../../constants/Colors';
import { font } from '../../constants/Fonts';

const mono = Platform.select({ ios: 'Courier', default: 'monospace' });

export const createStyles = (u: number) => StyleSheet.create({
  scroll: { flexGrow: 1 },
  content: { flexGrow: 1, width: '100%', position: 'relative', backgroundColor: colors.white },
  banner: { position: 'absolute', top: 0, left: 0, right: 0, height: 257.3 * u },
  artwork: { width: '100%', height: '100%', position: 'absolute' },
  bottomArtwork: { width: '100%', height: 112.7 * u, position: 'absolute', bottom: 0 },
  bannerCopy: { position: 'absolute', left: 16 * u, top: 82 * u, alignItems: 'flex-start' },
  datePill: { borderRadius: 40 * u, paddingVertical: 8 * u, paddingHorizontal: 12 * u, backgroundColor: '#CDE05D' },
  date: { color: colors.ink, fontFamily: font.demi, fontSize: 12 * u, lineHeight: 15 * u },
  promoTitle: { color: colors.ink, fontFamily: font.bold, fontSize: 16 * u, lineHeight: 19.3 * u, marginTop: 9 * u },
  promoDescription: { fontSize: 12 * u, lineHeight: 15 * u, marginTop: 10 * u },
  partners: { position: 'absolute', top: 7 * u, right: 36 * u },
  display: {
    position: 'absolute', right: 13 * u, top: 36 * u, width: 162 * u, height: 60 * u,
    borderRadius: 8 * u, backgroundColor: '#FF8B14', borderWidth: 1.5 * u, borderColor: '#FFB146',
    paddingHorizontal: 5 * u, paddingTop: 4 * u, alignItems: 'center',
  },
  displayScreen: {
    width: '100%', backgroundColor: '#070702', borderRadius: 4 * u, borderWidth: 1.5 * u, borderColor: '#B64806',
    height: 41 * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
  },
  savingsLabel: { fontFamily: mono, fontSize: 10 * u, lineHeight: 10.5 * u, color: '#E0AE41' },
  savingsAmount: { color: '#FFD154', fontFamily: mono, fontSize: 11 * u },
  amount: { color: '#FFD154', fontFamily: mono, fontSize: 23 * u },
  displayCaption: {
    position: 'absolute', bottom: -5 * u, borderRadius: 20 * u, paddingHorizontal: 7 * u, paddingVertical: 3 * u,
    backgroundColor: '#044A4D', borderWidth: 1.5 * u, borderColor: '#FF9B2E',
  },
  displayCaptionText: { color: colors.white, fontFamily: font.demi, fontSize: 6.4 * u },
  legal: {
    position: 'absolute', top: 199 * u, right: 14 * u, color: colors.white,
    fontFamily: font.regular, fontSize: 3.1 * u, lineHeight: 4 * u, textAlign: 'center',
  },
  dots: { position: 'absolute', top: 273 * u, left: 0, right: 0 },
  help: {
    position: 'absolute', top: 277 * u, right: 14 * u, width: 48 * u, height: 48 * u,
    borderRadius: 24 * u, backgroundColor: '#EFEFEF', alignItems: 'center', justifyContent: 'center',
  },
  brand: { position: 'absolute', top: '46.67%', alignSelf: 'center' },
  shortcuts: { position: 'absolute', top: '64.65%', left: 28 * u, right: 28 * u },
  login: {
    position: 'absolute', top: '81.96%', left: 20 * u, right: 20 * u,
    minHeight: 48 * u, gap: 6 * u, borderRadius: 28 * u, backgroundColor: colors.turquoise,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
  },
  error: {
    position: 'absolute', top: '77.6%', left: 20 * u, right: 20 * u, textAlign: 'center',
    fontFamily: font.regular, fontSize: 12 * u, lineHeight: 18 * u, color: colors.dangerText,
  },
  loginText: { color: colors.ink, fontFamily: font.demi, fontSize: 14 * u },
  version: {
    position: 'absolute', top: '91.0%', left: 0, right: 0, textAlign: 'center',
    color: colors.muted, fontFamily: font.regular, fontSize: 14 * u,
  },
});

export type Styles = ReturnType<typeof createStyles>;
