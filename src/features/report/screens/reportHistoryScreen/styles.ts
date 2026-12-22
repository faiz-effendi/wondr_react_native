import { StyleSheet } from 'react-native';

export const createStyles = (u: number) => StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u },
  separator: { height: 14 * u },
  notice: { marginBottom: 14 * u },
});
