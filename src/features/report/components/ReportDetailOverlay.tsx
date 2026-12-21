import type { StyleProp, ViewStyle } from 'react-native';
import { ScrollView, StyleSheet } from 'react-native';
import { ErrorState, LoadingState } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { canRetry, getErrorMessage } from '../reportErrors';
import type { DetailState } from '../reportErrors';
import ReportContents from './ReportContents';

const createStyles = (u: number) => StyleSheet.create({
  detailContent: { gap: 16 * u },
  detailOverlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
});

interface ReportDetailOverlayProps {
  detail: DetailState;
  /** The list's content style, so the detail lines up with it. */
  contentStyle: StyleProp<ViewStyle>;
  onRetry: () => void;
}

/** One report drawn over the Riwayat laporan list: loading, error or its contents. */
export default function ReportDetailOverlay({ detail, contentStyle, onRetry }: ReportDetailOverlayProps) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <ScrollView style={styles.detailOverlay} contentContainerStyle={[contentStyle, styles.detailContent]}>
      {detail.status === 'loading' ? (
        <LoadingState label="Memuat detail laporan…" />
      ) : detail.status === 'error' ? (
        <ErrorState message={getErrorMessage(detail.error, true)} onRetry={canRetry(detail.error, true) ? onRetry : undefined} />
      ) : (
        <ReportContents report={detail.data} customer />
      )}
    </ScrollView>
  );
}
