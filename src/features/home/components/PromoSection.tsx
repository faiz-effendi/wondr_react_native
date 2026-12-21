import { StyleSheet, View } from 'react-native';
import { HorizontalCarousel, SectionHeading } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { promos } from '../data';
import PromoCard, { PROMO_WIDTH } from './PromoCard';
import { createSectionHeadingStyles } from './sectionHeadingStyles';

const createStyles = (u: number) => StyleSheet.create({
  promoSection: { marginTop: 25.5 * u },
  promoRow: { marginTop: 20 * u },
});

interface PromoSectionProps {
  onOpenPromo: (promoId: string) => void;
}

/** "Promos for you": the promo cards in a carousel. */
export default function PromoSection({ onOpenPromo }: PromoSectionProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const heading = useScreenStyles(createSectionHeadingStyles).styles;
  return (
    <View style={styles.promoSection}>
      <SectionHeading title="Promos for you" actionLabel="See All" style={heading.sectionHeading} titleStyle={heading.heading} actionStyle={heading.headingAction} actionTextStyle={heading.link} />
      <View style={styles.promoRow}>
        <HorizontalCarousel
          itemWidths={promos.map(() => PROMO_WIDTH * unit)}
          gap={12 * unit}
          padding={24 * unit}
          unit={unit}
          dotsGap={16 * unit}
          smallDots
        >
          {promos.map(promo => (
            <PromoCard key={promo.id} promo={promo} onPress={() => onOpenPromo(promo.id)} />
          ))}
        </HorizontalCarousel>
      </View>
    </View>
  );
}
