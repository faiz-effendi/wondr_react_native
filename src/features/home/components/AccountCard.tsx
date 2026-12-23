import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText, Badge, Button, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { images } from '@/shared/theme/images';
import { formatRupiah } from '@/shared/utils/format';
import type { Account } from '../data';

const createStyles = (u: number) => StyleSheet.create({
  // carousel: the Home card
  account: {
    width: 250 * u,
    height: 131 * u,
    borderRadius: 8 * u,
    backgroundColor: colors.orange,
    overflow: 'hidden',
    paddingHorizontal: 16 * u,
    paddingTop: 21 * u,
  },
  // The ornament gets the card's exact size (the PNG is 3x art without an @3x suffix).
  accountArt: { position: 'absolute', top: 0, left: 0, width: 250 * u, height: 131 * u },
  lightText: { color: colors.white },
  primary: {
    position: 'absolute',
    top: 16 * u,
    right: 16 * u,
    paddingHorizontal: 8 * u,
    paddingVertical: 0,
    height: 25 * u,
    backgroundColor: colors.white,
    borderRadius: 14 * u,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: colors.ink, fontFamily: font.demi, fontSize: 10 * u, lineHeight: 12.6 * u },
  accountNumber: { marginTop: 5.5 * u },
  balanceCaption: { marginTop: 12 * u },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 * u },
  eye: { width: 22 * u, height: 27 * u, alignItems: 'center', justifyContent: 'center' },
  // detail: the account-detail balance card
  card: { height: 150 * u, borderRadius: 16 * u, overflow: 'hidden', padding: 16 * u, justifyContent: 'space-between' },
  decorBig: { position: 'absolute', right: -50 * u, top: -50 * u, width: 170 * u, height: 170 * u, borderRadius: 85 * u, backgroundColor: colors.white, opacity: 0.22 },
  decorSmall: { position: 'absolute', right: -14 * u, bottom: -50 * u, width: 90 * u, height: 90 * u, borderRadius: 45 * u, backgroundColor: colors.white, opacity: 0.18 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  number: { marginTop: 2 * u },
  detailPrimary: { height: 25 * u, paddingHorizontal: 8 * u, paddingVertical: 0, borderRadius: 14 * u, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  detailPrimaryText: { color: colors.ink, fontFamily: font.demi, fontSize: 10 * u },
});

interface AccountCardProps {
  account: Account;
  /** 'carousel': the Home card, its balance hidden until the eye is tapped. 'detail': the account-detail balance card. */
  variant: 'carousel' | 'detail';
  onPress?: () => void;
}

export default function AccountCard({ account, variant, onPress }: AccountCardProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [balanceVisible, setBalanceVisible] = useState(false);

  if (variant === 'detail') {
    const ink = account.lightText ? colors.white : colors.ink;
    return (
      <View accessible accessibilityLabel={`${account.name}, ${account.number}, saldo tersedia ${formatRupiah(account.balance)}`}
        style={[styles.card, { backgroundColor: account.color }]}>
        <View pointerEvents="none" style={styles.decorBig} />
        <View pointerEvents="none" style={styles.decorSmall} />
        <View style={styles.cardTop}>
          <View>
            <AppText variant="caption" color={ink}>{account.name}</AppText>
            <AppText variant="subtitle" color={ink} style={styles.number}>{account.number}</AppText>
          </View>
          {account.primary ? <Badge label="Primary" style={styles.detailPrimary} textStyle={styles.detailPrimaryText} /> : null}
        </View>
        <View>
          <AppText variant="caption" color={ink}>Saldo tersedia</AppText>
          <AppText variant="headline" color={ink}>{formatRupiah(account.balance)}</AppText>
        </View>
      </View>
    );
  }

  const ink = account.lightText ? styles.lightText : null;
  return (
    <Button label={`${account.name}, ${account.number}`} onPress={onPress} style={[styles.account, { backgroundColor: account.color }]}>
      <Image source={images.accountCurve} resizeMode="stretch" style={styles.accountArt} />
      {account.primary ? <Badge label="Primary" style={styles.primary} textStyle={styles.primaryText} /> : null}
      <AppText variant="caption" style={ink}>{account.name}</AppText>
      <AppText variant="subtitle" style={[styles.accountNumber, ink]}>{account.number}</AppText>
      <AppText variant="caption" style={[styles.balanceCaption, ink]}>Available balance</AppText>
      <View style={styles.balanceRow}>
        <AppText variant="section" style={ink} accessibilityLabel={balanceVisible ? undefined : 'Balance hidden'}>
          {balanceVisible ? formatRupiah(account.balance) : 'Rp********'}
        </AppText>
        <Button
          label={balanceVisible ? 'Hide balance' : 'Show balance'}
          hitSlop={12 * unit}
          onPress={() => setBalanceVisible(visible => !visible)}
          style={styles.eye}
        >
          <WondrIcon name={balanceVisible ? 'eye-off-outline' : 'eye-outline'} size={15 * unit} color={account.lightText ? colors.white : colors.ink} />
        </Button>
      </View>
    </Button>
  );
}
