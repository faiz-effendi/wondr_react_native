import { StyleSheet } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

/** The Home section heading look (title, orange "See All"), passed to SectionHeading by each Home section. */
export const createSectionHeadingStyles = (u: number) => StyleSheet.create({
  sectionHeading: {
    marginHorizontal: 24 * u,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5 * u,
  },
  heading: { color: colors.ink, fontFamily: font.bold, fontSize: 16 * u, lineHeight: 20 * u },
  headingAction: { minHeight: 20 * u, minWidth: 34 * u, justifyContent: 'center', alignItems: 'flex-end' },
  link: { color: colors.orange, fontFamily: font.bold, fontSize: 12 * u, lineHeight: 15 * u, textDecorationLine: 'underline' },
});
