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
import type { ReportDetail, ReportEvent, ReportStatus } from '../../api';
import { createStyles } from './styles';

const categoryLabels = {
  LOGIN_ISSUE: 'Kendala login',
  CARD_REPLACEMENT: 'Penggantian kartu',
  FRAUD_INVESTIGATION: 'Investigasi penipuan',
  TRANSACTION_DISPUTE: 'Kendala transaksi',
  GENERAL: 'Umum',
} satisfies Record<ReportDetail['category'], string>;

const statusLabels: Record<ReportStatus, string> = {
  CREATED: 'Dibuat',
  IN_PROGRESS: 'Diproses',
  WAITING_CUSTOMER: 'Menunggu tanggapan',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return `${dateFormat.format(date)}, ${timeFormat.format(date).replace(':', '.')} WIB`;
}

function eventTitle(event: ReportEvent, previousStatus: ReportStatus | null) {
  if (event.type === 'CREATED') return 'Laporan dibuat';
  if (event.type === 'PUBLIC_UPDATE' && event.fromBank) return 'Pembaruan dari BNI';
  if (event.type === 'STATUS_CHANGED' && event.status) {
    if (event.status === 'IN_PROGRESS' && previousStatus === 'CREATED') return 'Laporan mulai diproses';
    if (event.status === 'WAITING_CUSTOMER') return 'Menunggu tanggapan';
    return `Laporan ${statusLabels[event.status].toLowerCase()}`;
  }
  return 'Pembaruan laporan';
}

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

function ReportContents({ report }: { report: ReportDetail }) {
  const { unit, styles } = useScreenStyles(createStyles);
  const rows: [string, string][] = [
    ['Kategori', categoryLabels[report.category]],
    ['Dibuat', formatDate(report.createdAt)],
    ['Pembaruan', formatDate(report.updatedAt)],
  ];
  if (report.slaDueAt) rows.push(['Target selesai', formatDate(report.slaDueAt)]);

  const chronological = [...report.events].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  let previousStatus: ReportStatus | null = null;
  const events = chronological.map((event, index) => {
    const title = eventTitle(event, previousStatus);
    previousStatus = event.status ?? previousStatus;
    return { event, title, key: `${event.time}-${index}` };
  }).reverse();
  const steps = ['Dibuat', 'Diproses', report.stage === 3 ? report.stageLabel : 'Selesai'];

  return (
    <>
      <View style={[styles.card, styles.progressCard]}>
        <Text accessibilityRole="header" style={styles.subheading}>Progres penanganan</Text>
        <View style={styles.steps}>
          {steps.map((label, index) => {
            const step = index + 1;
            return (
              <View key={label} style={styles.step} accessible accessibilityLabel={label} accessibilityState={{ selected: step === report.stage }}>
                {step < 3 ? <View style={[styles.stepLine, step < report.stage && styles.stepLineActive]} /> : null}
                <View style={[styles.stepDot, step <= report.stage && styles.stepActive]}>
                  {step < report.stage ? <WondrIcon name="check" size={14 * unit} /> : <Text style={styles.stepNumber}>{step}</Text>}
                </View>
                <Text style={styles.small}>{label}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.reportNumber}>
            <WondrIcon name="ticket-confirmation-outline" size={21 * unit} />
            <Text selectable style={styles.reportNumberText}>{report.ticketNumber}</Text>
          </View>
          <View style={styles.badge}><Text style={styles.badgeText}>{statusLabels[report.status]}</Text></View>
        </View>
        <Text accessibilityRole="header" style={styles.heading}>{report.subject}</Text>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.infoRow}>
            <Text style={styles.small}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
      {report.resolutionNotes?.trim() ? (
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.subheading}>Ringkasan penyelesaian</Text>
          <Text style={styles.bodyText}>{report.resolutionNotes}</Text>
        </View>
      ) : null}
      <Text accessibilityRole="header" style={styles.heading}>Riwayat pembaruan</Text>
      <View style={[styles.card, styles.timeline]}>
        {events.length === 0 ? <Text style={styles.bodyText}>Belum ada pembaruan untuk laporan ini.</Text> : null}
        {events.map(({ event, title, key }, index) => {
          const hasNext = index + 1 < events.length;
          return (
            <View key={key} style={styles.event}>
              <View style={styles.eventMarker}>
                {hasNext ? <View style={styles.eventLine} /> : null}
                <View style={[styles.eventDot, index === 0 && styles.eventLatest]} />
              </View>
              <View style={[styles.eventBody, hasNext && styles.eventSpaced]}>
                <Text style={styles.small}>{formatDate(event.time)}</Text>
                <Text style={styles.eventTitle}>{title}</Text>
                {event.message?.trim() ? <Text style={styles.bodyText}>{event.message}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}
