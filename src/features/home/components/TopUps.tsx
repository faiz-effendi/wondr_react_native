import { Image, StyleSheet, Text, View } from 'react-native';
import { AppText, Button, SectionHeading, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { images } from '@/shared/theme/images';
import { createSectionHeadingStyles } from './sectionHeadingStyles';

const createStyles = (u: number) => StyleSheet.create({
  topUps: { marginTop: 41 * u },
  topUpCards: { flexDirection: 'row', marginHorizontal: 24 * u, gap: 10 * u, marginTop: 16 * u },
  wallet: {
    width: 150 * u,
    height: 170 * u,
    borderRadius: 16 * u,
    backgroundColor: colors.lighterTurquoise,
    overflow: 'hidden',
  },
  walletArtwork: { height: 88 * u, padding: 12 * u, backgroundColor: colors.lightTurquoise },
  walletIcon: {
    width: 48 * u,
    height: 48 * u,
    borderRadius: 24 * u,
    backgroundColor: '#00ACCF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletCopy: { padding: 12 * u, gap: 3.75 * u },
  caption: { color: colors.ink, fontFamily: font.regular, fontSize: 10 * u, lineHeight: 12.4 * u },
  linkWallet: {
    width: 152 * u,
    height: 170 * u,
    borderRadius: 16 * u,
    borderWidth: 2 * u,
    borderStyle: 'dashed',
    borderColor: '#429E98',
    padding: 12 * u,
  },
  linkIcon: { width: 48 * u, height: 48 * u, borderRadius: 24 * u, backgroundColor: '#EC2426' },
  linkCopy: { color: colors.ink, fontFamily: font.regular, fontSize: 13.4 * u, lineHeight: 19.5 * u, marginTop: 20 * u, flex: 1 },
  linkStrong: { fontFamily: font.demi },
  linkPill: {
    height: 32 * u,
    borderRadius: 19 * u,
    backgroundColor: colors.turquoise,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkPillText: { color: colors.ink, fontFamily: font.demi, fontSize: 12 * u },
});

/** "Your top-ups": the GoPay balance card and the LinkAja invitation. */
export default function TopUps() {
  const { unit, styles } = useScreenStyles(createStyles);
  const heading = useScreenStyles(createSectionHeadingStyles).styles;
  return (
    <View style={styles.topUps}>
      <SectionHeading title="Your top-ups" style={heading.sectionHeading} titleStyle={heading.heading} actionStyle={heading.headingAction} actionTextStyle={heading.link} />
      <View style={styles.topUpCards}>
        <Button label="GoPay, balance Rp3.962" style={styles.wallet}>
          <View style={styles.walletArtwork}>
            <View style={styles.walletIcon}>
              <WondrIcon name="wallet" size={24 * unit} color={colors.white} />
            </View>
          </View>
          <View style={styles.walletCopy}>
            <AppText variant="subtitle">GoPay</AppText>
            <Text style={styles.caption}>Balance:</Text>
            <AppText variant="subtitle">Rp3.962</AppText>
          </View>
        </Button>
        <View style={styles.linkWallet}>
          <Image source={images.linkAja} resizeMode="cover" style={styles.linkIcon} />
          <Text style={styles.linkCopy}>
            Top-up your <Text style={styles.linkStrong}>LinkAja</Text> here!
          </Text>
          <Button label="Link LinkAja" style={styles.linkPill}>
            <Text style={styles.linkPillText}>Link</Text>
          </Button>
        </View>
      </View>
    </View>
  );
}
