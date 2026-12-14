import type { Shortcut } from '@/shared/types';
import type { Styles } from './styles';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/shared/components/Button';
import PillButton from '@/shared/components/PillButton';
import Brand from '@/shared/components/Brand';
import CarouselDots from '@/shared/components/CarouselDots';
import PartnerMarks from '@/shared/components/PartnerMarks';
import ShortcutGrid from '@/shared/components/ShortcutGrid';
import WondrIcon from '@/shared/components/WondrIcon';
import { colors } from '@/shared/theme/colors';
import { images } from '@/shared/theme/images';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import { ApiError } from '@/lib/http/httpClient';
import type { CustomerCredentials } from '../../api/customerAuthApi';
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
  canEnableBiometrics: boolean;
  biometricsEnabled: boolean;
  onSignIn: (credentials: CustomerCredentials) => Promise<void>;
  onBiometricSignIn: () => Promise<void>;
  onEnableBiometrics: () => Promise<void>;
  onLogin: () => void;
  onHelp: () => void;
}

function signInError(err: unknown, biometric: boolean): string {
  if (err instanceof ApiError) {
    if (err.code === 'INVALID_CREDENTIALS') return 'Nomor HP atau kata sandi salah.';
    if (err.status === 401) return 'Sesi berakhir. Masuk dengan nomor HP dan kata sandi.';
    if (err.status === 0) return 'Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.';
    if (err.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.';
    return 'Layanan login sedang bermasalah. Coba lagi sebentar lagi.';
  }
  return biometric ? 'Biometrik belum berhasil. Coba lagi atau masuk dengan kata sandi.' : 'Belum bisa masuk. Coba lagi.';
}

export default function LoginScreen({
  canEnableBiometrics, biometricsEnabled, onSignIn, onBiometricSignIn, onEnableBiometrics, onLogin, onHelp,
}: LoginScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [showEnrollment, setShowEnrollment] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  async function run(action: () => Promise<void>, onError: (error: unknown) => string) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    Keyboard.dismiss();
    try {
      await action();
    } catch (err) {
      setError(onError(err));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function handleCredentials() {
    if (!phone.trim() || !password) return;
    void run(async () => {
      await onSignIn({ phone: phone.trim(), password });
      setPassword('');
      if (canEnableBiometrics) setShowEnrollment(true);
      else onLogin();
    }, err => signInError(err, false));
  }

  function handleBiometrics() {
    void run(async () => {
      await onBiometricSignIn();
      onLogin();
    }, err => signInError(err, true));
  }

  function handleEnrollment() {
    void run(async () => {
      await onEnableBiometrics();
      onLogin();
    }, () => 'Biometrik belum aktif. Coba lagi atau lanjutkan tanpa biometrik.');
  }

  return (
    <KeyboardAvoidingView style={globalStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={[styles.content, { paddingBottom: insets.bottom + 24 * unit }]}>
          <Image source={images.loginBottom} resizeMode="stretch" style={styles.bottomArtwork} />
          <Promo unit={unit} styles={styles} />
          <View style={styles.dots}><CarouselDots count={5} unit={unit} /></View>
          {!showEnrollment ? (
            <Button label="Bantuan" onPress={() => { if (!busy.current) onHelp(); }} style={styles.help}>
              <WondrIcon name="headset" size={23 * unit} />
            </Button>
          ) : null}
          <View style={styles.brand}><Brand width={176 * unit} /></View>
          <View style={styles.form}>
            {showEnrollment ? (
              <>
                <Text accessibilityRole="header" style={styles.heading}>Aktifkan biometrik</Text>
                <Text style={styles.description}>Masuk lebih cepat dengan biometrik di perangkat ini.</Text>
                {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
                <PillButton icon="fingerprint" label={pending ? 'Memverifikasi…' : 'Aktifkan biometrik'} disabled={pending} onPress={handleEnrollment} />
                <PillButton label="Nanti saja" variant="secondary" disabled={pending} onPress={onLogin} />
              </>
            ) : (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Nomor HP</Text>
                  <TextInput accessibilityLabel="Nomor HP" autoComplete="tel" editable={!pending} keyboardType="phone-pad"
                    maxLength={20} onChangeText={setPhone} onSubmitEditing={() => passwordInput.current?.focus()}
                    returnKeyType="next" style={styles.input} value={phone} />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Kata sandi</Text>
                  <TextInput ref={passwordInput} accessibilityLabel="Kata sandi" autoCapitalize="none" autoComplete="current-password"
                    autoCorrect={false} editable={!pending} maxLength={72} onChangeText={setPassword}
                    onSubmitEditing={handleCredentials} returnKeyType="go" secureTextEntry style={styles.input} value={password} />
                </View>
                {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
                <PillButton label={pending ? 'Memverifikasi…' : 'Masuk'} disabled={pending || !phone.trim() || !password} onPress={handleCredentials} />
                {biometricsEnabled ? (
                  <PillButton label="Masuk dengan biometrik" icon="fingerprint" variant="secondary" disabled={pending} onPress={handleBiometrics} />
                ) : null}
              </>
            )}
          </View>
          {!showEnrollment && <View style={styles.shortcuts}><ShortcutGrid items={shortcuts} /></View>}
          <Text style={styles.version}>1.6.2</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
