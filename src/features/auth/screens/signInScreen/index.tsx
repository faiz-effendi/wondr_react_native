import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/shared/components/Button';
import PillButton from '@/shared/components/PillButton';
import ScreenHeader from '@/shared/components/ScreenHeader';
import TextField from '@/shared/components/TextField';
import WondrIcon from '@/shared/components/WondrIcon';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { globalStyles } from '@/shared/theme/globalStyles';
import { ApiError } from '@/lib/http/httpClient';
import type { CustomerCredentials } from '../../api/customerAuthApi';
import { createStyles } from './styles';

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

interface SignInScreenProps {
  canEnableBiometrics: boolean;
  biometricsEnabled: boolean;
  onSignIn: (credentials: CustomerCredentials) => Promise<void>;
  onBiometricSignIn: () => Promise<void>;
  onEnableBiometrics: () => Promise<void>;
  /** Signed in (and, where offered, past the biometrics step): open the dashboard. */
  onDone: () => void;
  onBack: () => void;
  onHelp: () => void;
}

/** Customer sign-in (FigCraft M01–M05) and the "enable biometrics" step that follows a password sign-in (M06). */
export default function SignInScreen({
  canEnableBiometrics, biometricsEnabled, onSignIn, onBiometricSignIn, onEnableBiometrics, onDone, onBack, onHelp,
}: SignInScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [showEnrollment, setShowEnrollment] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  // Android back: leave the form, or skip the biometrics step. Ignored while a request is running.
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy.current) return true;
      if (showEnrollment) onDone();
      else onBack();
      return true;
    });
    return () => subscription.remove();
  }, [showEnrollment, onBack, onDone]);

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
      setPhone('');
      setPassword('');
      if (canEnableBiometrics) setShowEnrollment(true);
      else onDone();
    }, err => signInError(err, false));
  }

  function handleBiometrics() {
    void run(async () => {
      await onBiometricSignIn();
      onDone();
    }, err => signInError(err, true));
  }

  function handleEnrollment() {
    void run(async () => {
      await onEnableBiometrics();
      onDone();
    }, () => 'Biometrik belum aktif. Coba lagi atau lanjutkan tanpa biometrik.');
  }

  const errorMessage = error ? (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
      <WondrIcon name="alert-circle-outline" size={16 * unit} color={colors.dangerText} />
      <Text style={styles.errorText}>{error}</Text>
    </View>
  ) : null;

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader
        title={showEnrollment ? 'Aktifkan biometrik' : 'Masuk'}
        onBack={showEnrollment ? undefined : () => { if (!busy.current) onBack(); }}
        right={showEnrollment ? undefined : (
          <Button label="Bantuan" onPress={() => { if (!busy.current) onHelp(); }} style={styles.help}>
            <WondrIcon name="headset" size={20 * unit} />
          </Button>
        )}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: showEnrollment ? 24 * unit : insets.bottom + 24 * unit }]}>
          {showEnrollment ? (
            <View style={styles.hint}>
              <View style={styles.iconTile}><WondrIcon name="fingerprint" size={24 * unit} /></View>
              <Text style={styles.hintText}>Masuk lebih cepat dengan biometrik di perangkat ini.</Text>
            </View>
          ) : (
            <>
              <View style={styles.fields}>
                <TextField label="Nomor HP" accessibilityLabel="Nomor HP" autoComplete="tel" editable={!pending} keyboardType="phone-pad"
                  maxLength={20} onChangeText={setPhone} onSubmitEditing={() => passwordInput.current?.focus()}
                  placeholder="Contoh: 08XXXXXXXXXX" returnKeyType="next" value={phone} />
                <TextField label="Kata sandi" accessibilityLabel="Kata sandi" inputRef={passwordInput} autoCapitalize="none"
                  autoComplete="current-password" autoCorrect={false} editable={!pending} maxLength={72} onChangeText={setPassword}
                  onSubmitEditing={handleCredentials} placeholder="Masukkan kata sandi" returnKeyType="go" secureTextEntry value={password} />
              </View>
              {errorMessage}
              <PillButton label={pending ? 'Memverifikasi…' : 'Masuk'} disabled={pending || !phone.trim() || !password}
                onPress={handleCredentials} style={styles.primary} />
              {biometricsEnabled ? (
                <PillButton label="Masuk dengan biometrik" icon="fingerprint" variant="secondary" disabled={pending}
                  onPress={handleBiometrics} style={styles.secondary} />
              ) : null}
            </>
          )}
        </ScrollView>
        {showEnrollment ? (
          <View style={[styles.footer, { paddingBottom: insets.bottom + 16 * unit }]}>
            {errorMessage}
            <PillButton icon="fingerprint" label={pending ? 'Memverifikasi…' : 'Aktifkan biometrik'} disabled={pending} onPress={handleEnrollment} />
            <PillButton label="Nanti saja" variant="secondary" disabled={pending} onPress={onDone} />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
