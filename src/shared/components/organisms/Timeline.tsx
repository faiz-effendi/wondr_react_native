import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';

// Vertical list of dated updates, latest first (report "Riwayat pembaruan").
const createStyles = (u: number) => StyleSheet.create({
  timeline: { gap: 0 },
  event: { flexDirection: 'row', alignItems: 'stretch', gap: 12 * u },
  eventMarker: { width: 14 * u, alignItems: 'center' },
  eventLine: {
    position: 'absolute',
    width: 1,
    top: 8 * u,
    bottom: -8 * u,
    backgroundColor: colors.heroBorder,
  },
  eventDot: {
    width: 11 * u,
    height: 11 * u,
    marginTop: 4 * u,
    borderRadius: 6 * u,
    borderWidth: 1,
    borderColor: colors.heroBorder,
    backgroundColor: colors.white,
  },
  eventLatest: { backgroundColor: colors.turquoise, borderColor: colors.turquoise },
  eventBody: { flex: 1, gap: 5 * u },
  eventSpaced: { paddingBottom: 18 * u },
  eventTitle: { color: colors.ink, fontFamily: font.bold, fontSize: 15 * u },
  bodyText: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 20 * u },
  small: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u },
});

export interface TimelineItem {
  key: string;
  time: string;
  title: string;
  body?: string;
}

interface TimelineProps {
  /** Latest first. */
  items: TimelineItem[];
  emptyText: string;
}

export default function Timeline({ items, emptyText }: TimelineProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.timeline}>
      {items.length === 0 ? <Text style={styles.bodyText}>{emptyText}</Text> : null}
      {items.map((item, index) => {
        const hasNext = index + 1 < items.length;
        return (
          <View key={item.key} style={styles.event}>
            <View style={styles.eventMarker}>
              {hasNext ? <View style={styles.eventLine} /> : null}
              <View style={[styles.eventDot, index === 0 && styles.eventLatest]} />
            </View>
            <View style={[styles.eventBody, hasNext && styles.eventSpaced]}>
              <Text style={styles.small}>{item.time}</Text>
              <Text style={styles.eventTitle}>{item.title}</Text>
              {item.body ? <Text style={styles.bodyText}>{item.body}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
