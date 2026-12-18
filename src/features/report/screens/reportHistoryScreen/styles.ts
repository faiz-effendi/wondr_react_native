import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

export const createStyles = (u: number) => StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 24 * u, paddingTop: 16 * u },
  detailContent: { gap: 16 * u },
  detailOverlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
  separator: { height: 14 * u },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22 * u,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.heroBorder,
    padding: 16 * u,
    gap: 10 * u,
  },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 8 * u },
  cardCopy: { flex: 1 },
  subject: { color: colors.ink, fontFamily: font.bold, fontSize: 18 * u, lineHeight: 24 * u },
  category: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u },
  updated: { color: colors.textSecondary, fontFamily: font.demi, fontSize: 12 * u, lineHeight: 18 * u },
  emptyCard: { marginTop: 56 * u, paddingVertical: 24 * u, alignItems: 'center', gap: 12 * u },
  emptyTitle: { color: colors.ink, fontFamily: font.bold, textAlign: 'center', fontSize: 20 * u },
  iconTile: {
    width: 56 * u,
    height: 56 * u,
    borderRadius: 18 * u,
    backgroundColor: colors.selected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedback: { paddingVertical: 18 * u, gap: 12 * u },
  message: { color: colors.textSecondary, fontFamily: font.regular, textAlign: 'center', fontSize: 14 * u, lineHeight: 20 * u },
});
