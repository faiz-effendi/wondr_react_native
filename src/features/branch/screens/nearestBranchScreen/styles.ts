import { StyleSheet } from 'react-native';

export const createStyles = (u: number) => StyleSheet.create({
  body: { flex: 1, overflow: 'hidden' },
  // The field on the white card of the design: filled, without an outline.
  search: { minHeight: 50 * u, borderWidth: 0, backgroundColor: '#F5F5F5' },
});
