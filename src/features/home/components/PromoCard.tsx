import { Image, StyleSheet, Text, View } from 'react-native';
import Button from '@/shared/components/Button';
import PartnerMarks from '@/shared/components/PartnerMarks';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import type { Promo } from '../data';

export const PROMO_WIDTH = 300;
export const PROMO_HEIGHT = 170;

const createStyles = (u: number) => StyleSheet.create({
  card: { width: PROMO_WIDTH * u, height: PROMO_HEIGHT * u, borderRadius: 8 * u, overflow: 'hidden' },
  photo: { position: 'absolute', top: 0, right: 0, width: 158.7 * u, height: '100%' },
  disc: { position: 'absolute', top: 34 * u, right: 22 * u, width: 116 * u, height: 116 * u, borderRadius: 58 * u, alignItems: 'center', justifyContent: 'center' },
  partners: { position: 'absolute', top: 6 * u, right: 28 * u },
  copy: { position: 'absolute', top: 32 * u, left: 16 * u, alignItems: 'flex-start', gap: 9 * u },
  date: { borderRadius: 15 * u, paddingVertical: 6 * u, paddingHorizontal: 8 * u },
  dateText: { color: colors.ink, fontFamily: font.demi, fontSize: 10 * u, lineHeight: 12.6 * u },
  title: { color: colors.ink, fontFamily: font.bold, fontSize: 14 * u, lineHeight: 17.1 * u },
  subtitle: { color: colors.ink, fontFamily: font.regular, fontSize: 10 * u, lineHeight: 12.4 * u },
  legal: {
    position: 'absolute', bottom: 10 * u, right: 9 * u, maxWidth: 105 * u, color: colors.ink,
    fontFamily: font.regular, fontSize: 2.6 * u, lineHeight: 3.5 * u, textAlign: 'center',
    backgroundColor: '#FFFFFFBB', paddingHorizontal: 2 * u, paddingVertical: u,
  },
});

interface PromoCardProps {
  promo: Promo;
  /** Without it the card is a plain banner (the detail screen). */
  onPress?: () => void;
}

/** Promo banner of the dashboard carousel and of the promo detail screen. */
export default function PromoCard({ promo, onPress }: PromoCardProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const { artwork } = promo;
  const body = (
    <>
      {artwork.kind === 'photo' ? (
        <Image source={artwork.source} resizeMode="stretch" style={styles.photo} />
      ) : (
        <View style={[styles.disc, { backgroundColor: artwork.disc }]}>
          <Image source={artwork.source} resizeMode="contain" style={{ width: artwork.width * unit, height: artwork.height * unit }} />
        </View>
      )}
      <View style={styles.partners}><PartnerMarks unit={unit * 0.92} /></View>
      <View style={styles.copy}>
        <View style={[styles.date, { backgroundColor: promo.pill }]}><Text style={styles.dateText}>{promo.date}</Text></View>
        <Text style={styles.title}>{promo.title}</Text>
        <Text style={styles.subtitle}>{promo.subtitle}</Text>
      </View>
      <Text style={styles.legal}>
        {'BNI berizin dan diawasi oleh Otoritas Jasa Keuangan & Bank Indonesia |\nBNI merupakan peserta penjaminan LPS | bni.co.id | BNI Call 1500046'}
      </Text>
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={promo.fullTitle} style={[styles.card, { backgroundColor: promo.background }]}>{body}</View>
    );
  }
  return <Button label={promo.fullTitle} onPress={onPress} style={[styles.card, { backgroundColor: promo.background }]}>{body}</Button>;
}
