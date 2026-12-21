import { Image, StyleSheet, Text, View } from 'react-native';
import { Button, HorizontalCarousel, SectionHeading, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { images } from '@/shared/theme/images';
import { accounts } from '../data';
import AccountCard from './AccountCard';
import { createSectionHeadingStyles } from './sectionHeadingStyles';

const createStyles = (u: number) => StyleSheet.create({
  accounts: { paddingTop: 17.5 * u },
  cards: { marginTop: 15.5 * u },
  portfolio: {
    width: 66 * u,
    height: 131 * u,
    borderRadius: 8 * u,
    backgroundColor: colors.lighterTurquoise,
    overflow: 'hidden',
    paddingHorizontal: 8 * u,
    paddingVertical: 16 * u,
    justifyContent: 'space-between',
  },
  // The ornament gets the tile's exact size (the PNG is 3x art without an @3x suffix).
  portfolioArt: { position: 'absolute', top: 0, left: 0, width: 66 * u, height: 131 * u },
  portfolioIcon: {
    width: 32 * u,
    height: 32 * u,
    borderRadius: 18 * u,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portfolioText: { color: colors.ink, fontFamily: font.demi, fontSize: 10 * u, lineHeight: 12 * u },
});

interface AccountSectionProps {
  onOpenAccount: (accountId: string) => void;
  onOpenPortfolio: () => void;
}

/** "Your transaction accounts": the See Portfolio tile and one card per account, in a carousel. */
export default function AccountSection({ onOpenAccount, onOpenPortfolio }: AccountSectionProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const heading = useScreenStyles(createSectionHeadingStyles).styles;
  return (
    <View style={styles.accounts}>
      <SectionHeading title="Your transaction accounts" actionLabel="See All" style={heading.sectionHeading} titleStyle={heading.heading} actionStyle={heading.headingAction} actionTextStyle={heading.link} />
      <View style={styles.cards}>
        <HorizontalCarousel
          itemWidths={[66 * unit, ...accounts.map(() => 250 * unit)]}
          gap={4 * unit}
          padding={24 * unit}
          unit={unit}
          dotsGap={12 * unit}
        >
          <Button label="See Portfolio" onPress={onOpenPortfolio} style={styles.portfolio}>
            <Image source={images.portfolioCurve} resizeMode="stretch" style={styles.portfolioArt} />
            <View style={styles.portfolioIcon}>
              <WondrIcon name="chart-pie-outline" size={21 * unit} />
            </View>
            <Text style={styles.portfolioText}>{'See\nPortfolio'}</Text>
          </Button>
          {accounts.map(account => (
            <AccountCard key={account.id} account={account} variant="carousel" onPress={() => onOpenAccount(account.id)} />
          ))}
        </HorizontalCarousel>
      </View>
    </View>
  );
}
