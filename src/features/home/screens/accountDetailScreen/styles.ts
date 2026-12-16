import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u, gap: 24 * u },
  card: { height: 150 * u, borderRadius: 16 * u, overflow: 'hidden', padding: 16 * u, justifyContent: 'space-between' },
  decorBig: { position: 'absolute', right: -50 * u, top: -50 * u, width: 170 * u, height: 170 * u, borderRadius: 85 * u, backgroundColor: colors.white, opacity: 0.22 },
  decorSmall: { position: 'absolute', right: -14 * u, bottom: -50 * u, width: 90 * u, height: 90 * u, borderRadius: 45 * u, backgroundColor: colors.white, opacity: 0.18 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: 15 * u },
  number: { fontFamily: font.bold, fontSize: 16 * u, lineHeight: 20 * u, marginTop: 2 * u },
  primary: { height: 25 * u, paddingHorizontal: 8 * u, borderRadius: 14 * u, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.ink, fontFamily: font.demi, fontSize: 10 * u },
  balanceCaption: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: 15 * u },
  balance: { fontFamily: font.bold, fontSize: 24 * u, lineHeight: 32 * u },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.ink, fontFamily: font.bold, fontSize: 20 * u, lineHeight: 25 * u },
  link: { color: colors.orange, fontFamily: font.bold, fontSize: 12 * u, lineHeight: 15 * u, textDecorationLine: 'underline' },
  history: { gap: 12 * u },
});

export type Styles = ReturnType<typeof createStyles>;
