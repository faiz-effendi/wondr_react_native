import type { CardIntent, Shortcut } from '@/shared/types';
import { useLayoutEffect, useRef, useState } from 'react';
import { Linking, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/shared/components/Button';
import WondrIcon from '@/shared/components/WondrIcon';
import { colors } from '@/shared/theme/colors';
import { ApiError } from '@/lib/http/httpClient';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import { createStyles } from './styles';

const noop = () => {};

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
  const biometricRequest = useRef<AbortController | null>(null);
  const reportLabel = signedIn ? 'Riwayat laporan' : 'Cek laporan';

  useLayoutEffect(() => () => biometricRequest.current?.abort(), []);

  async function handleCardService(intent: CardIntent) {
    if (biometricRequest.current) return;
    setError('');
    if (signedIn) {
      onOpenCardSettings(intent);
      return;
    }
    if (!biometricsEnabled) {
      onSignInRequired();
      return;
    }
    const request = new AbortController();
    biometricRequest.current = request;
    try {
      await onBiometricSignIn(request.signal);
      if (!request.signal.aborted) onOpenCardSettings(intent);
    } catch (err) {
      if (request.signal.aborted) return;
      // 401: the stored token is gone or was refused (CustomerAuth already cleared it), so sign in with the password.
      if (err instanceof ApiError && err.status === 401) onSignInRequired();
      else if (err instanceof ApiError && err.status === 0) setError('Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.');
      else setError('Biometrik belum berhasil. Coba lagi atau masuk dengan kata sandi.');
    } finally {
      biometricRequest.current = null;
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
          <View style={styles.search}>
            <WondrIcon name="magnify" size={24 * unit} />
            <TextInput
              accessibilityLabel="Cari pertanyaan"
              value={query}
              onChangeText={setQuery}
              placeholder="Ketik pertanyaanmu"
              placeholderTextColor={colors.muted}
              style={styles.searchInput}
            />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Keluhan populer</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcuts}>
            {popularComplaints.map(({ label, icon, color, intent }) => (
              <Button key={label} label={label} onPress={intent ? () => handleCardService(intent) : noop} style={styles.shortcut}>
                <View style={[styles.shortcutIcon, { backgroundColor: color }]}>
                  <WondrIcon name={icon} size={30 * unit} />
                </View>
                <Text style={styles.shortcutLabel}>{label}</Text>
              </Button>
            ))}
          </ScrollView>

          <Text style={[styles.sectionTitle, styles.helpTitle]}>Butuh bantuan lain?</Text>
          <View style={styles.options}>
            <Button label="Telepon bebas pulsa" onPress={onOpenCall} style={styles.option}>
              <View style={[styles.optionIcon, styles.phoneIcon]}><WondrIcon name="phone-outline" size={26 * unit} /></View>
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>Telepon bebas pulsa</Text>
                <Text style={styles.optionDescription}>Hubungi CS lewat internet</Text>
              </View>
              <WondrIcon name="chevron-right" size={24 * unit} />
            </Button>
            <View style={styles.divider} />
            <Button label="WhatsApp BNI" onPress={openingWhatsApp ? undefined : openWhatsApp} style={styles.option}>
              <View style={[styles.optionIcon, styles.whatsappIcon]}><WondrIcon name="whatsapp" size={28 * unit} /></View>
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>CS WhatsApp Bot</Text>
                <Text style={styles.optionDescription}>{openingWhatsApp ? 'Membuka WhatsApp…' : 'Chat dengan WhatsApp BNI'}</Text>
              </View>
              <WondrIcon name="chevron-right" size={24 * unit} />
            </Button>
          </View>
          <Text accessibilityRole="header" style={[styles.sectionTitle, styles.reportTitle]}>
            {signedIn ? 'Laporan ke CS' : 'Riwayat laporan'}
          </Text>
          <View style={styles.options}>
            <Button label={reportLabel} onPress={onOpenReports} style={[styles.option, styles.reportOption]}>
              <View style={[styles.optionIcon, styles.ticket]}>
                <WondrIcon name="ticket-confirmation-outline" size={24 * unit} />
              </View>
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>{reportLabel}</Text>
                <Text style={styles.optionDescription}>{signedIn ? 'Lihat laporan di akunmu' : 'Lihat perkembangan laporan'}</Text>
              </View>
              <WondrIcon name="chevron-right" size={24 * unit} />
            </Button>
          </View>
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        </View>
      </ScrollView>
    </View>
  );
}
