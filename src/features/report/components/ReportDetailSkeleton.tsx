import { StyleSheet, View } from 'react-native';
import { Skeleton, SkeletonGroup } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { createReportDetailStyles } from './reportDetailStyles';

const STEPS = [1, 2, 3];
const ROWS = [1, 2, 3];

const createStyles = (u: number) => StyleSheet.create({
  content: { gap: 16 * u },
  steps: { flexDirection: 'row', justifyContent: 'space-around' },
  step: { alignItems: 'center', gap: 7 * u },
});

/** A report while it loads: the cards of ReportContents (progress, details, updates) without their text. */
export default function ReportDetailSkeleton() {
  const { styles } = useScreenStyles(createStyles);
  const { styles: detail } = useScreenStyles(createReportDetailStyles);

  return (
    <SkeletonGroup label="Memuat detail laporan…" style={styles.content}>
      <View style={[detail.card, detail.progressCard]}>
        <Skeleton width="55%" height={20} />
        <View style={styles.steps}>
          {STEPS.map(step => (
            <View key={step} style={styles.step}>
              <Skeleton width={24} height={24} />
              <Skeleton width={56} height={14} />
            </View>
          ))}
        </View>
      </View>
      <View style={detail.card}>
        <View style={detail.cardHeader}>
          <Skeleton width="50%" height={16} />
          <Skeleton width={72} height={26} />
        </View>
        <Skeleton width="85%" height={24} />
        {ROWS.map(row => (
          <View key={row} style={detail.infoRow}>
            <Skeleton width="25%" height={16} />
            <Skeleton width="40%" height={16} />
          </View>
        ))}
      </View>
      <Skeleton width="50%" height={24} />
      <View style={detail.card}>
        <Skeleton width="60%" height={16} />
        <Skeleton width="90%" height={16} />
        <Skeleton width="40%" height={14} />
      </View>
    </SkeletonGroup>
  );
}
