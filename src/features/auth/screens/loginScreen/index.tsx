import type { Shortcut } from '@/shared/types';
import { Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Brand, CarouselDots, ShortcutGrid, WondrIcon } from '@/shared/components';
import { colors } from '@/shared/theme/colors';
import { images } from '@/shared/theme/images';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import LoginPromo from '../../components/LoginPromo';
import { createStyles } from './styles';

const shortcuts: Shortcut[] = [
  { label: 'E-Wallet', icon: 'wallet-plus-outline', color: colors.turquoise },
  { label: 'QRIS', icon: 'qris-scan', color: colors.yellow },
  { label: 'TapCash', icon: 'tapcash', color: colors.orange },
  { label: 'Mobile Tunai', icon: 'cellphone-arrow-down-variant', color: colors.turquoise },
];

interface LoginScreenProps {
  /** Opens the sign-in form (SignInScreen). */
  onOpenSignIn: () => void;
  onHelp: () => void;
}

/** Welcome page (FigCraft 02): promo banner, shortcuts and the Login button. The form lives on SignInScreen. */
export default function LoginScreen({ onOpenSignIn, onHelp }: LoginScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={globalStyles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Bottom only: the banner goes under the status bar. */}
        <SafeAreaView edges={['bottom']} style={styles.content}>
          <Image source={images.loginBottom} resizeMode="stretch" style={styles.bottomArtwork} />
          <LoginPromo />
          <View style={styles.dots}><CarouselDots count={5} unit={unit} /></View>
          <Button label="Bantuan" onPress={onHelp} style={styles.help}>
            <WondrIcon name="headset" size={23 * unit} />
          </Button>
          <View style={styles.brand}><Brand width={176 * unit} /></View>
          <View style={styles.shortcuts}><ShortcutGrid items={shortcuts} /></View>
          <Button label="Login" onPress={onOpenSignIn} style={styles.login}>
            <WondrIcon name="fingerprint" size={21 * unit} />
            <Text style={styles.loginLabel}>Login</Text>
          </Button>
          <Text style={styles.version}>1.6.2</Text>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}
