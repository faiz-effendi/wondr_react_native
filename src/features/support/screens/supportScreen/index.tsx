import type { CardIntent, Shortcut } from '@/shared/types';
import { useRef, useState } from 'react';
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
  /** Biometric sign-in is set up on this device (a refresh token waits in the vault). */
  biometricsEnabled: boolean;
  /** Customer sign-in with that token; rejects with a 401 ApiError when it is gone or refused. */
  onBiometricSignIn: () => Promise<void>;
  /** Opens the sign-in form (no biometric sign-in, or it was refused). */
  onSignInRequired: () => void;
  onBack: () => void;
  onOpenGuestCall: () => void;
  onOpenReportLookup: () => void;
  onOpenCardSettings: (intent: CardIntent) => void;
}

export default function SupportScreen({
  biometricsEnabled, onBiometricSignIn, onSignInRequired, onBack, onOpenGuestCall, onOpenReportLookup, onOpenCardSettings,
}: SupportScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [error, setError] = useState('');
  const [openingWhatsApp, setOpeningWhatsApp] = useState(false);
  const [query, setQuery] = useState('');
  const busy = useRef(false);

  /**
   * Card services sign the customer in: biometric sign-in when it is set up, otherwise the sign-in form. After the card
   * screen, back leads to Beranda with that session.
   */
  async function handleCardService(intent: CardIntent) {
    if (busy.current) return;
    setError('');
    if (!biometricsEnabled) {
      onSignInRequired();
      return;
    }
    busy.current = true;
    try {
      await onBiometricSignIn();
      onOpenCardSettings(intent);
    } catch (err) {
      // 401: the stored token is gone or was refused (CustomerAuth already cleared it), so sign in with the password.
      if (err instanceof ApiError && err.status === 401) onSignInRequired();
      else if (err instanceof ApiError && err.status === 0) setError('Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.');
      else setError('Biometrik belum berhasil. Coba lagi atau masuk dengan kata sandi.');
    } finally {
      busy.current = false;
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
          <Button label="Kembali ke login" onPress={onBack} style={styles.back}>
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
            <Button label="Telepon bebas pulsa" onPress={onOpenGuestCall} style={styles.option}>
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
          <Text accessibilityRole="header" style={[styles.sectionTitle, styles.reportTitle]}>Riwayat laporan</Text>
          <View style={styles.options}>
            <Button label="Cek laporan" onPress={onOpenReportLookup} style={[styles.option, styles.reportOption]}>
              <View style={[styles.optionIcon, styles.phoneIcon]}>
                <WondrIcon name="ticket-confirmation-outline" size={24 * unit} />
              </View>
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>Cek laporan</Text>
                <Text style={styles.optionDescription}>Lihat perkembangan laporan</Text>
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
