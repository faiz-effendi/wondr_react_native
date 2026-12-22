import { StyleSheet, View } from 'react-native';
import { Skeleton, SkeletonGroup } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { createReportDetailStyles } from './reportDetailStyles';
import { createReportItemStyles } from './ReportListItem';

const CARDS = [1, 2, 3, 4];

const createStyles = (u: number) => StyleSheet.create({
  list: { gap: 14 * u },
  // Half the difference between a text line and its block, so a card is as high as the real one.
  line: { marginVertical: 2 * u },
});

/** Riwayat laporan while the first page loads: the cards of ReportListItem without their text. */
export default function ReportListSkeleton() {
  const { styles } = useScreenStyles(createStyles);
  const { styles: item } = useScreenStyles(createReportItemStyles);
  const { styles: header } = useScreenStyles(createReportDetailStyles);

  return (
    <SkeletonGroup label="Memuat laporan…" style={styles.list}>
      {CARDS.map(card => (
        <View key={card} style={item.card}>
          <View style={header.cardHeader}>
            <Skeleton width="50%" height={16} />
            <Skeleton width={72} height={22} />
          </View>
          <View>
            <Skeleton width="80%" height={20} style={styles.line} />
            <Skeleton width="40%" height={14} style={styles.line} />
          </View>
          <Skeleton width="60%" height={14} style={styles.line} />
        </View>
      ))}
    </SkeletonGroup>
  );
}
