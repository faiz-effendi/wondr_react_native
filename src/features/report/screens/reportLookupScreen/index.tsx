import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '@/lib/http/httpClient';
import PillButton from '@/shared/components/PillButton';
import ScreenHeader from '@/shared/components/ScreenHeader';
import WondrIcon from '@/shared/components/WondrIcon';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { globalStyles } from '@/shared/theme/globalStyles';
import { lookupReport } from '../../api';
import type { ReportDetail } from '../../api';
import ReportContents from '../../components/ReportContents';
import { createStyles } from './styles';

type LookupError = { title: string; message: string; kind: 'invalid' | 'missing' | 'unavailable' | 'rateLimit' };

interface ReportLookupScreenProps {
  onBack: () => void;
}

export default function ReportLookupScreen({ onBack }: ReportLookupScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reportInput = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneInput = useRef<ComponentRef<typeof TextInput>>(null);
  const generation = useRef(0);
  const busy = useRef(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reportNumber, setReportNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<LookupError | null>(null);
  const [loading, setLoading] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);
  const ticketNumber = reportNumber.trim();
  const phone = phoneNumber.trim();
  const canSearch = Boolean(ticketNumber && phone && ticketNumber.length <= 30 && phone.length <= 20);

  const handleBack = useCallback(() => {
    if (report) {
      setReport(null);
      return;
    }
    generation.current += 1;
    setPhoneNumber('');
    onBack();
  }, [onBack, report]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => listener.remove();
  }, [handleBack]);

  useEffect(() => () => {
    generation.current += 1;
    if (retryTimer.current !== null) clearTimeout(retryTimer.current);
  }, []);

  async function search() {
    if (busy.current || rateLimited || !canSearch) return;
    busy.current = true;
    const requestGeneration = ++generation.current;
    setLoading(true);
    setError(null);
    reportInput.current?.blur();
    phoneInput.current?.blur();
    try {
      const detail = await lookupReport(ticketNumber, phone);
      if (generation.current !== requestGeneration) return;
      setReportNumber('');
      setPhoneNumber('');
      setReport(detail);
    } catch (err) {
      if (generation.current !== requestGeneration) return;
      if (err instanceof ApiError && err.status === 404) {
        setError({ kind: 'missing', title: 'Laporan tidak ditemukan', message: 'Periksa nomor laporan dan nomor HP, lalu coba lagi.' });
      } else if (err instanceof ApiError && err.status === 400) {
        setError({ kind: 'invalid', title: 'Data laporan belum sesuai', message: 'Periksa nomor laporan dan nomor HP, lalu coba lagi.' });
      } else if (err instanceof ApiError && err.status === 429) {
        setError({ kind: 'rateLimit', title: 'Terlalu banyak percobaan', message: 'Tunggu sebentar sebelum mencoba lagi.' });
        if (err.retryAfterSec && err.retryAfterSec > 0) {
          setRateLimited(true);
          retryTimer.current = setTimeout(() => { setRateLimited(false); retryTimer.current = null; }, err.retryAfterSec * 1000);
        }
      } else {
        setError({
          kind: 'unavailable',
          title: 'Laporan belum bisa dicek',
          message: err instanceof ApiError && err.status === 0 ? 'Periksa koneksi internet, lalu coba lagi.' : 'Tunggu sebentar, lalu coba lagi.',
        });
      }
    } finally {
      if (generation.current === requestGeneration) {
        busy.current = false;
        setLoading(false);
      }
    }
  }

  function editNumber() {
    setError(null);
    reportInput.current?.focus();
  }

  const showFieldError = error?.kind === 'invalid' || error?.kind === 'missing';

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title={report ? 'Detail laporan' : 'Cek laporan'} onBack={handleBack} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <ScrollView key={report ? 'detail' : 'form'} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 * unit }]} keyboardShouldPersistTaps="handled">
          {report ? <ReportContents report={report} /> : (
            <>
              <View style={styles.hint}>
                <View style={styles.iconTile}><WondrIcon name="ticket-confirmation-outline" size={24 * unit} /></View>
                <Text style={styles.hintText}>Pakai nomor laporan yang kamu terima dari CS.</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Nomor laporan</Text>
                <TextInput
                  ref={reportInput}
                  accessibilityLabel="Nomor laporan"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  editable={!loading}
                  maxLength={30}
                  onChangeText={value => { setReportNumber(value); if (showFieldError) setError(null); }}
                  onSubmitEditing={() => phoneInput.current?.focus()}
                  placeholder="Contoh: TKT-20261210-0001"
                  placeholderTextColor={colors.textSecondary}
                  returnKeyType="next"
                  selectTextOnFocus
                  style={[styles.input, showFieldError && styles.inputError]}
                  submitBehavior="submit"
                  value={reportNumber}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Nomor HP</Text>
                <TextInput
                  ref={phoneInput}
                  accessibilityLabel="Nomor HP"
                  accessibilityHint="Pakai nomor HP yang dicatat CS saat laporan dibuat."
                  autoComplete="off"
                  autoCorrect={false}
                  editable={!loading}
                  keyboardType="phone-pad"
                  maxLength={20}
                  onChangeText={value => { setPhoneNumber(value); if (showFieldError) setError(null); }}
                  onSubmitEditing={() => void search()}
                  placeholder="Contoh: 08XXXXXXXXXX"
                  placeholderTextColor={colors.textSecondary}
                  returnKeyType="search"
                  style={[styles.input, showFieldError && styles.inputError]}
                  value={phoneNumber}
                />
                <Text style={styles.bodyText}>Pakai nomor HP yang dicatat CS saat laporan dibuat.</Text>
              </View>
              {error ? (
                <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.alert}>
                  <Text style={styles.alertTitle}>{error.title}</Text>
                  <Text style={styles.alertBody}>{error.message}</Text>
                </View>
              ) : null}
              {error?.kind === 'missing' ? (
                <PillButton label="Ubah nomor" onPress={editNumber} style={styles.button} />
              ) : (
                <PillButton
                  label={loading ? 'Mencari laporan…' : error?.kind === 'unavailable' || error?.kind === 'rateLimit' ? 'Coba lagi' : 'Cek laporan'}
                  disabled={!canSearch || loading || rateLimited}
                  onPress={() => void search()}
                  style={styles.button}
                />
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
