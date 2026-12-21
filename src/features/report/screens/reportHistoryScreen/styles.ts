import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';

export const createStyles = (u: number) => StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u },
  detailContent: { gap: 16 * u },
  detailOverlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
  separator: { height: 14 * u },
});
