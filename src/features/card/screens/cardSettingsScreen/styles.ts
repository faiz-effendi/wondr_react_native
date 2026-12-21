import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
export const createStyles = (u: number) => StyleSheet.create({
  content: { flexGrow: 1, backgroundColor: colors.white },
  header: { paddingBottom: 12 * u },
  cardWrap: { paddingHorizontal: 24 * u, marginTop: 24 * u },
});

export type Styles = ReturnType<typeof createStyles>;
