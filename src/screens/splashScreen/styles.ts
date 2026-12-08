import { StyleSheet } from 'react-native';
import { colors } from '../../constants/Colors';

export const createStyles = (u: number) => StyleSheet.create({
  screen: { backgroundColor: colors.orange, alignItems: 'center' },
  background: { width: '100%', height: '100%', position: 'absolute' },
  brand: { position: 'absolute', top: '46.88%' },
  footer: {
    position: 'absolute', top: '86.8%', left: 24 * u, right: 24 * u,
    fontSize: 10 * u, lineHeight: 12 * u, textAlign: 'center',
  },
});

export type Styles = ReturnType<typeof createStyles>;
