import type { Shortcut } from '../../types';
import type { Styles } from './styles';
import { Image, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../components/common/Button';
import Brand from '../../components/presentation/Brand';
import CarouselDots from '../../components/presentation/CarouselDots';
import PartnerMarks from '../../components/presentation/PartnerMarks';
import ShortcutGrid from '../../components/presentation/ShortcutGrid';
import WondrIcon from '../../components/presentation/WondrIcon';
import { colors } from '../../constants/Colors';
import { images } from '../../constants/Images';
import useBiometricAuth from '../../hooks/useBiometricAuth';
import useScreenStyles from '../../hooks/useScreenStyles';
import { globalStyles } from '../../styles/GlobalStyle';
import { createStyles } from './styles';

const shortcuts: Shortcut[] = [
  { label: 'E-Wallet', icon: 'wallet-plus-outline', color: colors.turquoise },
  { label: 'QRIS', icon: 'qris-scan', color: colors.yellow },
  { label: 'TapCash', icon: 'tapcash', color: colors.orange },
  { label: 'Mobile Tunai', icon: 'cellphone-arrow-down-variant', color: colors.turquoise },
];

interface PromoProps { unit: number; styles: Styles }

function Promo({ unit, styles }: PromoProps) {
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
        {'BNI berizin dan diawasi oleh Otoritas Jasa Keuangan & Bank Indonesia |\nBNI merupakan peserta penjaminan LPS | bni.co.id | BNI Call 1500046'}
      </Text>
    </Button>
  );
}

interface LoginScreenProps {
  onLogin: () => void;
  onHelp: () => void;
}

export default function LoginScreen({ onLogin, onHelp }: LoginScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { authenticate, authenticating, error } = useBiometricAuth();

  async function handleLogin() {
    if (authenticating) return;
    const ok = await authenticate({ promptMessage: 'Verifikasi sidik jari untuk login' });
    if (ok) onLogin();
  }

  return (
    <View style={globalStyles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.content, { minHeight: 720 * unit + insets.bottom }]}>
          <Image source={images.loginBottom} resizeMode="stretch" style={styles.bottomArtwork} />
          <Promo unit={unit} styles={styles} />
          <View style={styles.dots}><CarouselDots count={5} unit={unit} /></View>
          <Button label="Bantuan" onPress={onHelp} style={styles.help}><WondrIcon name="headset" size={23 * unit} /></Button>
          <View style={styles.brand}><Brand width={176 * unit} /></View>
          <View style={styles.shortcuts}><ShortcutGrid items={shortcuts} /></View>
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <Button label="Login" onPress={authenticating ? undefined : handleLogin} style={styles.login}>
            <WondrIcon name="fingerprint" size={21 * unit} />
            <Text style={styles.loginText}>{authenticating ? 'Memverifikasi…' : 'Login'}</Text>
          </Button>
          <Text style={styles.version}>1.6.2</Text>
        </View>
      </ScrollView>
    </View>
  );
}
