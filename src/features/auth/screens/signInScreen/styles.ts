import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';

export const createStyles = (u: number) => StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 24 * u, paddingTop: 24 * u },
  // The phone field and the demo accounts are above `outside`, which is above the rest of the form.
  phoneField: { zIndex: 2 },
  accounts: { position: 'absolute', left: 24 * u, right: 24 * u, marginTop: 8 * u, zIndex: 2 },
  outside: { ...StyleSheet.absoluteFill, zIndex: 1 },
  passwordField: { marginTop: 24 * u },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6 * u, marginTop: 12 * u, paddingHorizontal: 2 * u },
  primary: { marginTop: 24 * u },
  secondary: { marginTop: 12 * u },
  help: { width: 40 * u, height: 40 * u, borderRadius: 20 * u, backgroundColor: colors.grey, alignItems: 'center', justifyContent: 'center' },
});

export type Styles = ReturnType<typeof createStyles>;
