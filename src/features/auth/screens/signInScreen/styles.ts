import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';

export const createStyles = (u: number) => StyleSheet.create({
  keyboard: { flex: 1 },
  content: { paddingHorizontal: 24 * u, paddingTop: 24 * u },
  fields: { gap: 24 * u },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6 * u, marginTop: 12 * u, paddingHorizontal: 2 * u },
  primary: { marginTop: 24 * u },
  secondary: { marginTop: 12 * u },
  help: { width: 40 * u, height: 40 * u, borderRadius: 20 * u, backgroundColor: colors.grey, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 24 * u, paddingTop: 12 * u, gap: 12 * u, backgroundColor: colors.white },
});

export type Styles = ReturnType<typeof createStyles>;
