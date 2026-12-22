import type { StyleProp, ViewStyle } from 'react-native';
import { ScrollView, StyleSheet } from 'react-native';
import { ErrorState, InlineAlert } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import type { ReportDetail } from '../api';
import { canRetry, getErrorMessage } from '../reportErrors';
import ReportContents from './ReportContents';
import ReportDetailSkeleton from './ReportDetailSkeleton';

const createStyles = (u: number) => StyleSheet.create({
  detailContent: { gap: 16 * u },
  detailOverlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
});

interface ReportDetailOverlayProps {
  /** Undefined until it is loaded. */
  report: ReportDetail | undefined;
  /** Why loading or updating the report failed. */
  error: Error | null;
  /** The list's content style, so the detail lines up with it. */
  contentStyle: StyleProp<ViewStyle>;
  onRetry: () => void;
}

/** One report drawn over the Riwayat laporan list: loading, error or its contents. */
export default function ReportDetailOverlay({ report, error, contentStyle, onRetry }: ReportDetailOverlayProps) {
  const { styles } = useScreenStyles(createStyles);
  // A report that is gone or no longer allowed is not shown from the cache either.
  const unavailable = error !== null && !canRetry(error, true);
  return (
    <ScrollView style={styles.detailOverlay} contentContainerStyle={[contentStyle, styles.detailContent]}>
      {report && !unavailable ? (
        <>
          {error ? (
            <InlineAlert appearance="box" title="Laporan belum diperbarui" message={getErrorMessage(error, true)} />
          ) : null}
          <ReportContents report={report} customer />
        </>
      ) : error ? (
        <ErrorState message={getErrorMessage(error, true)} onRetry={unavailable ? undefined : onRetry} />
      ) : (
        <ReportDetailSkeleton />
      )}
    </ScrollView>
  );
}
