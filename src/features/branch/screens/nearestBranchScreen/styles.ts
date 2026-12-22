import { StyleSheet } from 'react-native';

export const createStyles = (u: number) => StyleSheet.create({
  body: { flex: 1, overflow: 'hidden' },
  floating: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 * u, paddingHorizontal: 24 * u, paddingBottom: 16 * u },
  locate: { borderRadius: 22 * u, boxShadow: `0 ${2 * u}px ${6 * u}px rgba(17, 17, 17, 0.25)` },
  notice: { flex: 1, paddingHorizontal: 12 * u, paddingVertical: 10 * u },
  // The field on the white card of the design: filled, without an outline.
  search: { minHeight: 50 * u, borderWidth: 0, backgroundColor: '#F5F5F5' },
});
