import { Text, View } from 'react-native';
import { WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import type { ReportDetail, ReportEvent, ReportStatus, ReportSummary } from '../api';
import { formatDate } from '@/shared/utils/format';
import { categoryLabels, statusLabels } from '../reportPresentation';
import { createReportDetailStyles } from './reportDetailStyles';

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

export function ReportCardHeader({ report, customer = false, compact = false, selectable = false }: {
  report: ReportSummary;
  customer?: boolean;
  compact?: boolean;
  selectable?: boolean;
}) {
  const { unit, styles } = useScreenStyles(createReportDetailStyles);
  const completed = customer && report.status === 'COMPLETED';

  return (
    <View style={styles.cardHeader}>
      <View style={styles.reportNumber}>
        <WondrIcon name="ticket-confirmation-outline" size={(compact ? 20 : 21) * unit} />
        <Text selectable={selectable} style={styles.reportNumberText}>{report.ticketNumber}</Text>
      </View>
      <View style={[styles.badge, completed && styles.badgeCompleted, compact && styles.badgeCompact]}>
        <Text style={[styles.badgeText, completed && styles.badgeCompletedText, compact && styles.badgeCompactText]}>
          {statusLabels[report.status]}
        </Text>
      </View>
    </View>
  );
}

export default function ReportContents({ report, customer = false }: { report: ReportDetail; customer?: boolean }) {
  const { unit, styles } = useScreenStyles(createReportDetailStyles);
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
  const completed = customer && report.status === 'COMPLETED';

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
                  {step < report.stage || completed ? <WondrIcon name="check" size={14 * unit} /> : <Text style={styles.stepNumber}>{step}</Text>}
                </View>
                <Text style={styles.small}>{label}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <View style={styles.card}>
        <ReportCardHeader report={report} customer={customer} selectable />
        <Text accessibilityRole="header" style={styles.heading}>{report.subject}</Text>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.infoRow}>
            <Text style={styles.small}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>
      {!customer && report.resolutionNotes?.trim() ? (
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