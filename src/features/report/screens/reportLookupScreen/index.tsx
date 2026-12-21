import { useCallback, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getApiErrorMessage, isApiError } from '@/lib/http/apiErrors';
import { HintCard, InlineAlert, PillButton, ScreenHeader, TextField } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import useAbortableRequest from '@/shared/hooks/useAbortableRequest';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import useAsyncAction from '@/shared/hooks/useAsyncAction';
import useCooldown from '@/shared/hooks/useCooldown';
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
  const [reportNumber, setReportNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [report, setReport] = useState<ReportDetail | null>(null);
  const { run, pending: loading, busy, error, setError } = useAsyncAction<LookupError>();
  const request = useAbortableRequest();
  const rateLimit = useCooldown();
  const ticketNumber = reportNumber.trim();
  const phone = phoneNumber.trim();
  const canSearch = Boolean(ticketNumber && phone && ticketNumber.length <= 30 && phone.length <= 20);

  const handleBack = useCallback(() => {
    if (report) {
      setReport(null);
      return;
    }
    request.abort();
    setPhoneNumber('');
    onBack();
  }, [onBack, report]);

  useAndroidBack(handleBack);

  function toLookupError(err: unknown): LookupError {
    if (isApiError(err, 404)) return { kind: 'missing', title: 'Laporan tidak ditemukan', message: 'Periksa nomor laporan dan nomor HP, lalu coba lagi.' };
    if (isApiError(err, 400)) return { kind: 'invalid', title: 'Data laporan belum sesuai', message: 'Periksa nomor laporan dan nomor HP, lalu coba lagi.' };
    if (isApiError(err, 429)) {
      if (err.retryAfterSec && err.retryAfterSec > 0) rateLimit.start(err.retryAfterSec);
      return { kind: 'rateLimit', title: 'Terlalu banyak percobaan', message: 'Tunggu sebentar sebelum mencoba lagi.' };
    }
    return { kind: 'unavailable', title: 'Laporan belum bisa dicek', message: getApiErrorMessage(err, { fallback: 'Tunggu sebentar, lalu coba lagi.' }) };
  }

  async function search() {
    if (busy.current || rateLimit.active || !canSearch) return;
    reportInput.current?.blur();
    phoneInput.current?.blur();
    await run(async () => {
      const signal = request.next();
      try {
        const detail = await lookupReport(ticketNumber, phone);
        if (signal.aborted) return;
        setReportNumber('');
        setPhoneNumber('');
        setReport(detail);
      } catch (err) {
        if (signal.aborted) return; // left the screen: ignore, as the generation check did
        throw err;
      } finally {
        request.done(signal);
      }
    }, toLookupError);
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
              <HintCard icon="ticket-confirmation-outline" text="Pakai nomor laporan yang kamu terima dari CS." />
              <TextField
                label="Nomor laporan"
                inputRef={reportInput}
                style={styles.field}
                error={showFieldError}
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!loading}
                maxLength={30}
                onChangeText={value => { setReportNumber(value); if (showFieldError) setError(null); }}
                onSubmitEditing={() => phoneInput.current?.focus()}
                placeholder="Contoh: TKT-20261210-0001"
                returnKeyType="next"
                selectTextOnFocus
                submitBehavior="submit"
                value={reportNumber}
              />
              <TextField
                label="Nomor HP"
                inputRef={phoneInput}
                style={styles.field}
                error={showFieldError}
                helperText="Pakai nomor HP yang dicatat CS saat laporan dibuat."
                accessibilityHint="Pakai nomor HP yang dicatat CS saat laporan dibuat."
                autoComplete="off"
                autoCorrect={false}
                editable={!loading}
                keyboardType="phone-pad"
                maxLength={20}
                onChangeText={value => { setPhoneNumber(value); if (showFieldError) setError(null); }}
                onSubmitEditing={() => void search()}
                placeholder="Contoh: 08XXXXXXXXXX"
                returnKeyType="search"
                value={phoneNumber}
              />
              {error ? <InlineAlert appearance="box" title={error.title} message={error.message} /> : null}
              {error?.kind === 'missing' ? (
                <PillButton label="Ubah nomor" onPress={editNumber} style={styles.button} />
              ) : (
                <PillButton
                  label={loading ? 'Mencari laporan…' : error?.kind === 'unavailable' || error?.kind === 'rateLimit' ? 'Coba lagi' : 'Cek laporan'}
                  disabled={!canSearch || loading || rateLimit.active}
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
