import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { Button, PartnerMarks } from '@/shared/components';
import { BNI_LEGAL_TEXT } from '@/shared/constants/legal';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { globalStyles } from '@/shared/theme/globalStyles';
import { images } from '@/shared/theme/images';

const mono = Platform.select({ ios: 'Courier', default: 'monospace' });

const createStyles = (u: number) => StyleSheet.create({
  banner: { position: 'absolute', top: 0, left: 0, right: 0, height: 257.3 * u },
  artwork: { width: '100%', height: '100%', position: 'absolute' },
  bannerCopy: { position: 'absolute', left: 16 * u, top: 82 * u, alignItems: 'flex-start' },
  datePill: { borderRadius: 40 * u, paddingVertical: 8 * u, paddingHorizontal: 12 * u, backgroundColor: '#CDE05D' },
  date: { color: colors.ink, fontFamily: font.demi, fontSize: 12 * u, lineHeight: 15 * u },
  promoTitle: { color: colors.ink, fontFamily: font.bold, fontSize: 16 * u, lineHeight: 19.3 * u, marginTop: 9 * u },
  promoDescription: { fontSize: 12 * u, lineHeight: 15 * u, marginTop: 10 * u },
  partners: { position: 'absolute', top: 7 * u, right: 36 * u },
  display: {
    position: 'absolute', right: 13 * u, top: 36 * u, width: 162 * u, height: 60 * u,
    borderRadius: 8 * u, backgroundColor: '#FF8B14', borderWidth: 1.5 * u, borderColor: '#FFB146',
    paddingHorizontal: 5 * u, paddingTop: 4 * u, alignItems: 'center',
  },
  displayScreen: {
    width: '100%', backgroundColor: '#070702', borderRadius: 4 * u, borderWidth: 1.5 * u, borderColor: '#B64806',
    height: 41 * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
  },
  savingsLabel: { fontFamily: mono, fontSize: 10 * u, lineHeight: 10.5 * u, color: '#E0AE41' },
  savingsAmount: { color: '#FFD154', fontFamily: mono, fontSize: 11 * u },
  amount: { color: '#FFD154', fontFamily: mono, fontSize: 23 * u },
  displayCaption: {
    position: 'absolute', bottom: -5 * u, borderRadius: 20 * u, paddingHorizontal: 7 * u, paddingVertical: 3 * u,
    backgroundColor: '#044A4D', borderWidth: 1.5 * u, borderColor: '#FF9B2E',
  },
  displayCaptionText: { color: colors.white, fontFamily: font.demi, fontSize: 6.4 * u },
  legal: {
    position: 'absolute', top: 199 * u, right: 14 * u, color: colors.white,
    fontFamily: font.regular, fontSize: 3.1 * u, lineHeight: 4 * u, textAlign: 'center',
  },
});

/** The year-end promo banner at the top of the welcome page (FigCraft 02). Not a PromoCard: its layout is its own. */
export default function LoginPromo() {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <Button label="Selalu Ada Cara Baru Rayain Akhir Tahunmu" style={styles.banner}>
      <Image source={images.loginBanner} resizeMode="stretch" style={styles.artwork} />
      <View style={styles.partners}><PartnerMarks unit={unit * 1.12} light /></View>
      <View style={styles.display}>
        <View style={styles.displayScreen}>
          <Text style={styles.savingsLabel}>{'HEMAT\nHINGGA'}</Text>
          <Text style={styles.savingsAmount}>Rp<Text style={styles.amount}>2,6</Text> Juta</Text>
        </View>
        <View style={styles.displayCaption}>
          <Text style={styles.displayCaptionText}>dengan QRIS wondr &amp; Kartu BNI</Text>
        </View>
      </View>
      <View style={styles.bannerCopy}>
        <View style={styles.datePill}><Text style={styles.date}>25 Nov - 10 Jan</Text></View>
        <Text style={styles.promoTitle}>{'Selalu Ada Cara\nBaru Rayain\nAkhir Tahunmu'}</Text>
        <Text style={[globalStyles.text, styles.promoDescription]}>QRIS &amp; Kartu BNI</Text>
      </View>
      <Text style={styles.legal}>
        {BNI_LEGAL_TEXT}
      </Text>
    </Button>
  );
}
