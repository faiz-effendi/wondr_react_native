import { useCallback, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Keyboard, Pressable, TextInput, View } from 'react-native';
import { getApiErrorMessage, isApiError } from '@/lib/http/apiErrors';
import { ConfirmDialog, HintCard, InlineAlert, PillButton, ScreenTemplate, TextField } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import useAbortableRequest from '@/shared/hooks/useAbortableRequest';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import useAsyncAction from '@/shared/hooks/useAsyncAction';
import useCooldown from '@/shared/hooks/useCooldown';
import { lookupReport } from '../../api';
import type { ReportDetail } from '../../api';
import ReportContents from '../../components/ReportContents';
import TicketHistoryDropdown from '../../components/TicketHistoryDropdown';
import useTicketHistory from '../../hooks/useTicketHistory';
import { createStyles } from './styles';

type LookupError = { title: string; message: string; kind: 'invalid' | 'missing' | 'unavailable' | 'rateLimit' };

interface ReportLookupScreenProps {
  /** Filled in when the form opens. Only the phone number is then missing. */
  initialTicketNumber?: string;
  onBack: () => void;
}

export default function ReportLookupScreen({ initialTicketNumber, onBack }: ReportLookupScreenProps) {
  const { styles } = useScreenStyles(createStyles);
  const reportInput = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [reportNumber, setReportNumber] = useState(initialTicketNumber ?? '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [report, setReport] = useState<ReportDetail | null>(null);
  const history = useTicketHistory();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyTop, setHistoryTop] = useState(0);
  const [ticketToDelete, setTicketToDelete] = useState<string | null>(null);
  const { run, pending: loading, busy, error, setError } = useAsyncAction<LookupError>();
  const request = useAbortableRequest();
  const rateLimit = useCooldown();
  const ticketNumber = reportNumber.trim();
  const phone = phoneNumber.trim();
  const historyShown = historyOpen && history.tickets.length > 0;
  const canSearch = Boolean(ticketNumber && phone && ticketNumber.length <= 30 && phone.length <= 20);

  const handleBack = useCallback(() => {
    if (report) {
      setReport(null);
      return;
    }
    if (historyShown) {
      setHistoryOpen(false);
      return;
    }
    request.abort();
    setPhoneNumber('');
    onBack();
  }, [historyShown, onBack, report]);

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
    setHistoryOpen(false);
    await run(async () => {
      const signal = request.next();
      try {
        const detail = await lookupReport(ticketNumber, phone);
        if (signal.aborted) return;
        setReportNumber('');
        setPhoneNumber('');
        setReport(detail);
        history.saveTicket(detail); // in the background: the report shows even when this fails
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

  function pickTicket(number: string) {
    setReportNumber(number);
    setHistoryOpen(false);
    if (showFieldError) setError(null);
    phoneInput.current?.focus();
  }

  function askToDelete(number: string) {
    Keyboard.dismiss();
    setTicketToDelete(number);
  }

  function confirmDelete() {
    if (ticketToDelete) history.removeTicket(ticketToDelete);
    setTicketToDelete(null);
  }

  const showFieldError = error?.kind === 'invalid' || error?.kind === 'missing';

  return (
    <ScreenTemplate
      title={report ? 'Detail laporan' : 'Cek laporan'}
      onBack={handleBack}
      keyboardAvoiding
      scrollKey={report ? 'detail' : 'form'}
      scrollProps={{ keyboardShouldPersistTaps: 'handled' }}
      contentContainerStyle={styles.content}
      overlay={(
        <ConfirmDialog
          visible={ticketToDelete !== null}
          title="Hapus nomor laporan ini?"
          confirmLabel="Hapus"
          confirmVariant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setTicketToDelete(null)}
        />
      )}
    >
      {report ? <ReportContents report={report} /> : (
        <>
          <HintCard icon="ticket-confirmation-outline" text="Pakai nomor laporan yang kamu terima dari CS." />
          {historyShown ? <Pressable accessible={false} onPress={() => setHistoryOpen(false)} style={styles.outside} /> : null}
          <View
            style={styles.numberField}
            onLayout={({ nativeEvent: { layout } }) => setHistoryTop(layout.y + layout.height)}
          >
            <TextField
              label="Nomor laporan"
              inputRef={reportInput}
              style={styles.field}
              error={showFieldError}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!loading}
              maxLength={30}
              onChangeText={value => { setReportNumber(value); setHistoryOpen(false); if (showFieldError) setError(null); }}
              onPress={() => setHistoryOpen(open => !open)}
              onSubmitEditing={() => { setHistoryOpen(false); phoneInput.current?.focus(); }}
              placeholder="Contoh: TKT-20261210-0001"
              returnKeyType="next"
              selectTextOnFocus
              submitBehavior="submit"
              value={reportNumber}
            />
          </View>
          {/* Not inside the field: Android gives a list no scroll gestures outside the bounds of its parent. */}
          {historyShown ? (
            <TicketHistoryDropdown
              tickets={history.tickets}
              removing={history.removing}
              removeFailed={history.removeFailed}
              onSelect={pickTicket}
              onRemove={askToDelete}
              style={[styles.history, { top: historyTop }]}
            />
          ) : null} 
          <TextField
            label="Nomor HP"
            inputRef={phoneInput}
            // Only when the form opens with a number: after a search it is empty.
            autoFocus={ticketNumber !== ''}
            style={styles.field}
            error={showFieldError}
            // helperText="Pakai nomor HP yang dicatat CS saat laporan dibuat."
            // accessibilityHint="Pakai nomor HP yang dicatat CS saat laporan dibuat."
            autoComplete="off"
            autoCorrect={false}
            editable={!loading}
            keyboardType="phone-pad"
            maxLength={20}
            onChangeText={value => { setPhoneNumber(value); if (showFieldError) setError(null); }}
            onSubmitEditing={() => void search()}
            placeholder="08XXXXXXXXXX"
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
    </ScreenTemplate>
  );
}
