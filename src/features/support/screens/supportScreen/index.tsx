import type { CardIntent, Shortcut } from '@/shared/types';
import { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Divider, IconTile, InlineAlert, ListRow, SearchField, ShortcutTile, WondrIcon } from '@/shared/components';
import { colors } from '@/shared/theme/colors';
import { getApiErrorMessage, isUnauthorized } from '@/lib/http/apiErrors';
import useAbortableRequest from '@/shared/hooks/useAbortableRequest';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import { noop } from '@/shared/utils/noop';
import { createStyles } from './styles';

const popularComplaints: Shortcut[] = [
  { label: 'Blokir kartu di wondr', icon: 'credit-card-lock-outline', color: colors.turquoise, intent: 'block' },
  { label: 'Lupa / reset PIN', icon: 'lock-reset', color: colors.violet, intent: 'changePin' },
  { label: 'Transfer gagal', icon: 'bank-transfer', color: colors.orange },
];

interface SupportScreenProps {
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
  onOpenReports: () => void;
  onOpenCardSettings: (intent: CardIntent) => void;
}

export default function SupportScreen({
  signedIn, biometricsEnabled, onBiometricSignIn, onSignInRequired, backLabel, onBack, onOpenCall, onOpenReports, onOpenCardSettings,
}: SupportScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [error, setError] = useState('');
  const [openingWhatsApp, setOpeningWhatsApp] = useState(false);
  const [query, setQuery] = useState('');
  const biometricRequest = useAbortableRequest();
  const reportLabel = signedIn ? 'Riwayat laporan' : 'Cek laporan';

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
    <View style={globalStyles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 * unit }]} keyboardShouldPersistTaps="handled">
        <View style={[styles.header, { paddingTop: insets.top + 12 * unit }]}>
          <Button label={backLabel} onPress={onBack} style={styles.back}>
            <WondrIcon name="arrow-left" size={24 * unit} />
          </Button>
          <Text style={styles.title}>Hai, ada yang bisa kami bantu?</Text>
          <SearchField
            accessibilityLabel="Cari pertanyaan"
            value={query}
            onChangeText={setQuery}
            placeholder="Ketik pertanyaanmu"
            style={styles.search}
          />
        </View>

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
                onPress={intent ? () => handleCardService(intent) : noop}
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
      </ScrollView>
    </View>
  );
}
