import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u, gap: 24 * u },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.ink, fontFamily: font.bold, fontSize: 20 * u, lineHeight: 25 * u },
  link: { color: colors.orange, fontFamily: font.bold, fontSize: 12 * u, lineHeight: 15 * u, textDecorationLine: 'underline' },
  history: { gap: 12 * u },
});

export type Styles = ReturnType<typeof createStyles>;
