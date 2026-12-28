import type { CardIntent, Shortcut } from '@/shared/types';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { Divider, IconTile, InlineAlert, ListRow, ScreenTemplate, SearchField, ShortcutTile } from '@/shared/components';
import { colors } from '@/shared/theme/colors';
import { getApiErrorMessage, isUnauthorized } from '@/lib/http/apiErrors';
import useAbortableRequest from '@/shared/hooks/useAbortableRequest';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { noop } from '@/shared/utils/noop';
import { createStyles } from './styles';

/** With an intent: a card service. Without: a call to CS about a failed transaction. */
const popularComplaints: Shortcut[] = [
  { label: 'Blokir kartu di wondr', icon: 'credit-card-lock-outline', color: colors.turquoise, intent: 'block' },
  { label: 'Lupa / reset PIN', icon: 'lock-reset', color: colors.violet, intent: 'changePin' },
  { label: 'Transfer gagal', icon: 'bank-transfer', color: colors.orange },
];

interface SupportScreenProps {
  /** Bantuan is the visible screen. It stays mounted under the screens it opens. */
  focused: boolean;
  signedIn: boolean;
  /** Biometric sign-in is set up on this device (a refresh token waits in the vault). */
  biometricsEnabled: boolean;
  /** Customer sign-in with that token; rejects with a 401 ApiError when it is gone or refused. */
  onBiometricSignIn: (signal: AbortSignal) => Promise<void>;
  /** Opens the sign-in form (no biometric sign-in, or it was refused). */
  onSignInRequired: () => void;
  backLabel: string;
  onBack: () => void;
  onOpenCall: () => void;
  /** "Transfer gagal": the call screen with that reason already selected. */
  onOpenTransactionCall: () => void;
  onOpenReports: () => void;
  onOpenCardSettings: (intent: CardIntent) => void;
}

export default function SupportScreen({
  focused, signedIn, biometricsEnabled, onBiometricSignIn, onSignInRequired, backLabel, onBack, onOpenCall, onOpenTransactionCall,
  onOpenReports, onOpenCardSettings,
}: SupportScreenProps) {
  const { styles } = useScreenStyles(createStyles);
  const [error, setError] = useState('');
  const [openingWhatsApp, setOpeningWhatsApp] = useState(false);
  const [query, setQuery] = useState('');
  const biometricRequest = useAbortableRequest();
  const abortBiometricRequest = biometricRequest.abort;
  const reportLabel = signedIn ? 'Riwayat laporan' : 'Cek laporan';

  // Leaving Bantuan cancels a running biometric sign-in, so it cannot open Card Settings over the next screen.
  useEffect(() => {
    if (focused) return;
    abortBiometricRequest();
    setError('');
  }, [focused, abortBiometricRequest]);

  async function handleCardService(intent: CardIntent) {
    if (biometricRequest.isActive()) return;
    setError('');
    if (signedIn) {
      onOpenCardSettings(intent);
      return;
    }
    if (!biometricsEnabled) {
      onSignInRequired();
      return;
    }
    const signal = biometricRequest.next();
    try {
      await onBiometricSignIn(signal);
      if (!signal.aborted) onOpenCardSettings(intent);
    } catch (err) {
      if (signal.aborted) return;
      // 401: the stored token is gone or was refused (CustomerAuth already cleared it), so sign in with the password.
      if (isUnauthorized(err)) onSignInRequired();
      else setError(getApiErrorMessage(err, { fallback: 'Biometrik belum berhasil. Coba lagi atau masuk dengan kata sandi.' }));
    } finally {
      biometricRequest.done(signal);
    }
  }

  async function openWhatsApp() {
    setError('');
    setOpeningWhatsApp(true);
    try {
      await Linking.openURL('https://wa.me/628115881946');
    } catch {
      setError('WhatsApp belum bisa dibuka. Coba lagi atau hubungi 08115881946.');
    } finally {
      setOpeningWhatsApp(false);
    }
  }

  return (
    <ScreenTemplate
      title="Hai, ada yang bisa kami bantu?"
      onBack={onBack}
      backLabel={backLabel}
      headerVariant="large"
      headerPlacement="scroll"
      headerContent={
        <SearchField
          accessibilityLabel="Cari pertanyaan"
          value={query}
          onChangeText={setQuery}
          placeholder="Ketik pertanyaanmu"
          style={styles.search}
        />
      }
      scrollProps={{ keyboardShouldPersistTaps: 'handled' }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.body}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Keluhan populer</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcuts}>
          {popularComplaints.map(({ label, icon, color, intent }) => (
            <ShortcutTile
              key={label}
              icon={icon}
              label={label}
              color={color}
              iconSize={30}
              onPress={intent ? () => handleCardService(intent) : onOpenTransactionCall}
              style={styles.shortcut}
              labelStyle={styles.shortcutLabel}
            />
          ))}
        </ScrollView>

        <Text style={[styles.sectionTitle, styles.helpTitle]}>Butuh bantuan lain?</Text>
        <View style={styles.options}>
          <ListRow
            title="Telepon bebas pulsa"
            description="Hubungi CS lewat internet"
            leading={<IconTile icon="phone-outline" size={46} iconSize={26} radius={16} background={colors.turquoise} />}
            onPress={onOpenCall}
          />
          <Divider />
          <ListRow
            title="CS WhatsApp Bot"
            description={openingWhatsApp ? 'Membuka WhatsApp…' : 'Chat dengan WhatsApp BNI'}
            accessibilityLabel="WhatsApp BNI"
            leading={<IconTile icon="whatsapp" size={46} iconSize={28} radius={16} background={colors.turquoise} />}
            onPress={openingWhatsApp ? noop : openWhatsApp}
          />
        </View>
        <Text accessibilityRole="header" style={[styles.sectionTitle, styles.reportTitle]}>
          {signedIn ? 'Laporan ke CS' : 'Riwayat laporan'}
        </Text>
        <View style={styles.options}>
          <ListRow
            title={reportLabel}
            description={signedIn ? 'Lihat laporan di akunmu' : 'Lihat perkembangan laporan'}
            leading={<IconTile icon="ticket-confirmation-outline" size={46} iconSize={24} radius={16} background={colors.orange} />}
            onPress={onOpenReports}
            style={styles.reportOption}
          />
        </View>
        {!!error && <InlineAlert message={error} textStyle={styles.error} />}
      </View>
    </ScreenTemplate>
  );
}
