import type { CardStatus } from '@/shared/types';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Button from '@/shared/components/Button';
import WondrIcon from '@/shared/components/WondrIcon';
import { cardInfo, formatCardNumber } from '../../constants/CardInfo';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { images } from '@/shared/theme/images';
import useScreenStyles from '@/shared/hooks/useScreenStyles';

const createStyles = (u: number) => StyleSheet.create({
  card: { aspectRatio: 1.586, borderRadius: 20 * u, backgroundColor: colors.ink, overflow: 'hidden', padding: 20 * u, justifyContent: 'space-between' },
  circle: { position: 'absolute', borderRadius: 999, opacity: 0.35 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 64 * u, height: 22 * u },
  badge: { borderRadius: 14 * u, paddingHorizontal: 12 * u, paddingVertical: 5 * u },
  badgeText: { fontFamily: font.demi, fontSize: 11 * u, color: colors.ink },
  badgeBlocked: { backgroundColor: colors.white },
  badgeBlockedText: { color: colors.dangerText },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 10 * u },
  numberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { fontFamily: font.bold, fontSize: 19 * u, letterSpacing: 1.5 * u, color: colors.white },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  label: { fontFamily: font.regular, fontSize: 9 * u, color: colors.line, marginBottom: 2 * u },
  value: { fontFamily: font.demi, fontSize: 12 * u, color: colors.white },
  type: { fontFamily: font.bold, fontSize: 13 * u, color: colors.white },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17,17,17,0.55)', alignItems: 'center', justifyContent: 'center' },
});

interface DigitalCardProps {
  status: CardStatus;
}

export default function DigitalCard({ status }: DigitalCardProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [revealed, setRevealed] = useState(false);
  const blocked = status === 'blocked';
  const showFull = revealed && !blocked;
  const tint = (color: string) => (blocked ? colors.muted : color);

  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={[styles.circle, { width: 190 * unit, height: 190 * unit, right: -60 * unit, top: -70 * unit, backgroundColor: tint(colors.orange) }]} />
      <View pointerEvents="none" style={[styles.circle, { width: 150 * unit, height: 150 * unit, right: 40 * unit, bottom: -90 * unit, backgroundColor: tint(colors.turquoise) }]} />
      <View pointerEvents="none" style={[styles.circle, { width: 90 * unit, height: 90 * unit, left: -30 * unit, bottom: 20 * unit, backgroundColor: tint(colors.lime) }]} />

      <View style={styles.topRow}>
        <Image source={images.bniWhite} resizeMode="contain" style={styles.logo} />
        <View style={[styles.badge, { backgroundColor: colors.lime }, blocked && styles.badgeBlocked]}>
          <Text style={[styles.badgeText, blocked && styles.badgeBlockedText]}>{blocked ? 'Diblokir' : 'Aktif'}</Text>
        </View>
      </View>

      <View style={styles.chipRow}>
        <WondrIcon name="integrated-circuit-chip" size={30 * unit} color={colors.yellow} />
        <WondrIcon name="contactless-payment" size={22 * unit} color={colors.white} />
      </View>

      <View style={styles.numberRow}>
        <Text style={styles.number} accessibilityLabel={showFull ? 'Nomor kartu' : 'Nomor kartu disembunyikan'}>
          {formatCardNumber(cardInfo.number, !showFull)}
        </Text>
        {!blocked && (
          <Button label={revealed ? 'Sembunyikan nomor kartu' : 'Tampilkan nomor kartu'} onPress={() => setRevealed(value => !value)}>
            <WondrIcon name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20 * unit} color={colors.white} />
          </Button>
        )}
      </View>

      <View style={styles.bottomRow}>
        <View>
          <Text style={styles.label}>Pemegang kartu</Text>
          <Text style={styles.value}>{cardInfo.holder}</Text>
        </View>
        <View>
          <Text style={styles.label}>Berlaku s/d</Text>
          <Text style={styles.value}>{cardInfo.expiry}</Text>
        </View>
        <Text style={styles.type}>{cardInfo.type}</Text>
      </View>

      {blocked && (
        <View pointerEvents="none" style={styles.overlay}>
          <WondrIcon name="lock" size={48 * unit} color={colors.white} />
        </View>
      )}
    </View>
  );
}
