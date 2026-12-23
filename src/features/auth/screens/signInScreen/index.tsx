import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import { Button, HintCard, InlineAlert, PillButton, ScreenFooter, ScreenTemplate, TextField, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import useAsyncAction from '@/shared/hooks/useAsyncAction';
import { getApiErrorMessage } from '@/lib/http/apiErrors';
import type { CustomerCredentials } from '../../api/customerAuthApi';
import { BiometricVerificationError } from '../../services/biometricVault';
import { createStyles } from './styles';

function signInError(err: unknown, biometric: boolean): string {
  return getApiErrorMessage(err, {
    codes: { INVALID_CREDENTIALS: 'Nomor HP atau kata sandi salah.' },
    status: {
      401: 'Sesi berakhir. Masuk dengan nomor HP dan kata sandi.',
      429: 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.',
    },
    fallback: 'Layanan login sedang bermasalah. Coba lagi sebentar lagi.',
    unknown: biometric ? 'Biometrik belum berhasil. Coba lagi atau masuk dengan kata sandi.' : 'Belum bisa masuk. Coba lagi.',
  });
}

const isCancelled = (err: unknown) => err instanceof BiometricVerificationError && err.reason === 'user_cancel';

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

/**
 * Customer sign-in (FigCraft M01–M05) and the "enable biometrics" step that follows a password sign-in (M06). With
 * biometrics enabled it asks for the fingerprint as soon as it opens; the form is what is left when that is cancelled.
 */
export default function SignInScreen({
  canEnableBiometrics, biometricsEnabled, onSignIn, onBiometricSignIn, onEnableBiometrics, onDone, onBack, onHelp,
}: SignInScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showEnrollment, setShowEnrollment] = useState(false);
  const { run, pending, busy, error } = useAsyncAction();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  // Android back: leave the form, or skip the biometrics step. Ignored while a request is running.
  useAndroidBack(() => {
    if (busy.current) return;
    if (showEnrollment) onDone();
    else onBack();
  });

  // Same order as before: guard, reset the error, hide the keyboard, then the request.
  function submit(action: () => Promise<void>, onError: (err: unknown) => string | null) {
    return run(async () => {
      Keyboard.dismiss();
      await action();
    }, onError);
  }

  function handleCredentials() {
    if (!phone.trim() || !password) return;
    void submit(async () => {
      await onSignIn({ phone: phone.trim(), password });
      setPhone('');
      setPassword('');
      if (canEnableBiometrics) setShowEnrollment(true);
      else onDone();
    }, err => signInError(err, false));
  }

  function handleBiometrics() {
    void submit(async () => {
      await onBiometricSignIn();
      onDone();
    }, err => isCancelled(err) ? null : signInError(err, true));
  }

  // Only when the screen opens: enabling biometrics later must not ask again.
  useEffect(() => {
    if (biometricsEnabled) handleBiometrics();
  }, []);

  function handleEnrollment() {
    void submit(async () => {
      await onEnableBiometrics();
      onDone();
    }, () => 'Biometrik belum aktif. Coba lagi atau lanjutkan tanpa biometrik.');
  }

  const errorMessage = error ? (
    <InlineAlert icon message={error} style={styles.error} />
  ) : null;

  return (
    <ScreenTemplate
      title={showEnrollment ? 'Aktifkan biometrik' : 'Masuk'}
      onBack={showEnrollment ? undefined : () => { if (!busy.current) onBack(); }}
      headerRight={showEnrollment ? undefined : (
        <Button label="Bantuan" onPress={() => { if (!busy.current) onHelp(); }} style={styles.help}>
          <WondrIcon name="headset" size={20 * unit} />
        </Button>
      )}
      keyboardAvoiding
      scrollProps={{ keyboardShouldPersistTaps: 'handled', showsVerticalScrollIndicator: false }}
      contentContainerStyle={[styles.content, showEnrollment && { paddingBottom: 24 * unit }]}
      footer={showEnrollment ? (
        <ScreenFooter>
          {errorMessage}
          <PillButton icon="fingerprint" label={pending ? 'Memverifikasi…' : 'Aktifkan biometrik'} disabled={pending} onPress={handleEnrollment} />
          <PillButton label="Nanti saja" variant="secondary" disabled={pending} onPress={onDone} />
        </ScreenFooter>
      ) : undefined}
    >
      {showEnrollment ? (
        <HintCard icon="fingerprint" text="Masuk lebih cepat dengan biometrik di perangkat ini." />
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
    </ScreenTemplate>
  );
}
