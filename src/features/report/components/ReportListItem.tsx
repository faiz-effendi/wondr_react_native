import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { formatDate } from '@/shared/utils/format';
import type { ReportSummary } from '../api';
import { categoryLabels, statusLabels } from '../reportPresentation';
import { ReportCardHeader } from './ReportContents';

/** Also used by ReportListSkeleton, so its cards stay the same size. */
export const createReportItemStyles = (u: number) => StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 22 * u,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.heroBorder,
    padding: 16 * u,
    gap: 10 * u,
  },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 8 * u },
  cardCopy: { flex: 1 },
  subject: { color: colors.ink, fontFamily: font.bold, fontSize: 18 * u, lineHeight: 24 * u },
  category: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u },
  updated: { color: colors.textSecondary, fontFamily: font.demi, fontSize: 12 * u, lineHeight: 18 * u },
});

interface ReportListItemProps {
  report: ReportSummary;
  onOpen: (ticketNumber: string) => void;
}

/** One report in Riwayat laporan. Memoised: loading the next page does not re-render the items already shown. */
function ReportListItem({ report, onOpen }: ReportListItemProps) {
  const { unit, styles } = useScreenStyles(createReportItemStyles);

  return (
    <Button
      label={`${report.subject}, ${report.ticketNumber}, ${statusLabels[report.status]}`}
      onPress={() => onOpen(report.ticketNumber)}
      style={styles.card}
    >
      <ReportCardHeader report={report} customer compact />
      <View style={styles.cardBody}>
        <View style={styles.cardCopy}>
          <Text style={styles.subject}>{report.subject}</Text>
          <Text style={styles.category}>{categoryLabels[report.category]}</Text>
        </View>
        <WondrIcon name="chevron-right" size={24 * unit} />
      </View>
      <Text style={styles.updated}>Diperbarui {formatDate(report.updatedAt)}</Text>
    </Button>
  );
}

export default memo(ReportListItem);
