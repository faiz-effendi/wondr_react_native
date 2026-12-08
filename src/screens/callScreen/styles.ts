import { StyleSheet } from 'react-native';
import { colors } from '../../constants/Colors';
import { font } from '../../constants/Fonts';

export const createStyles = (u: number) => StyleSheet.create({
  screen: { backgroundColor: '#EAF8F5' },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 24 * u },
  identity: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 * u, width: '100%' },
  rings: { width: 212 * u, height: 212 * u, alignItems: 'center', justifyContent: 'center', marginBottom: 12 * u },
  outerRing: { position: 'absolute', width: 180 * u, height: 180 * u, borderRadius: 90 * u, borderWidth: 1, borderColor: '#B9E5DD', alignItems: 'center', justifyContent: 'center' },
  innerRing: { position: 'absolute', width: 152 * u, height: 152 * u, borderRadius: 76 * u, backgroundColor: '#D5F0E9', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 120 * u, height: 120 * u, borderRadius: 60 * u, backgroundColor: colors.turquoise, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.bold, fontSize: 24 * u, color: colors.ink, textAlign: 'center', marginTop: 20 * u },
  subtitle: { fontFamily: font.regular, fontSize: 14 * u, color: '#4F6B66', marginTop: 8 * u },
  durationPill: { marginTop: 18 * u, flexDirection: 'row', alignItems: 'center', gap: 7 * u, backgroundColor: colors.white, paddingHorizontal: 15 * u, paddingVertical: 8 * u, borderRadius: 22 * u },
  dot: { width: 6 * u, height: 6 * u, borderRadius: 3 * u, backgroundColor: '#20816D' },
  duration: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink, fontVariant: ['tabular-nums'] },
  controls: { width: '100%', alignItems: 'center', paddingTop: 12 * u },
  toggleRow: { flexDirection: 'row', justifyContent: 'center', gap: 40 * u, marginBottom: 30 * u },
  control: { alignItems: 'center', width: 112 * u },
  controlButton: { width: 62 * u, height: 62 * u, borderRadius: 31 * u, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  activeButton: { backgroundColor: colors.turquoise, borderColor: colors.turquoise },
  pressed: { opacity: 0.65 },
  controlLabel: { fontFamily: font.demi, fontSize: 11 * u, color: colors.ink, marginTop: 10 * u, textAlign: 'center' },
  endButton: { width: 72 * u, height: 72 * u, borderRadius: 36 * u, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  endLabel: { fontFamily: font.demi, fontSize: 12 * u, color: colors.ink, marginTop: 12 * u },
});

export type Styles = ReturnType<typeof createStyles>;
