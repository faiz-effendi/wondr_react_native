import { StyleSheet, Text, View } from 'react-native';
import WondrIcon from '@/shared/components/WondrIcon';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import type { ListEntry } from '../data';

const createStyles = (u: number) => StyleSheet.create({
  card: { borderRadius: 16 * u, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.white, paddingHorizontal: 16 * u, paddingVertical: 4 * u },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingVertical: 12 * u },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  bubble: { width: 40 * u, height: 40 * u, borderRadius: 20 * u, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 2 * u },
  title: { color: colors.ink, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 20 * u },
  subtitle: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 12 * u, lineHeight: 16 * u },
  trailing: { flexShrink: 0, color: colors.ink, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 20 * u, textAlign: 'right' },
  positive: { color: colors.success },
});

interface EntryListProps {
  entries: ListEntry[];
}

/** Bordered list of rows: round icon, title with a caption, and a figure on the right. */
export default function EntryList({ entries }: EntryListProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.card}>
      {entries.map((entry, index) => (
        <View key={entry.id} accessible accessibilityLabel={`${entry.title}, ${entry.subtitle}, ${entry.trailing}`} style={[styles.row, index > 0 && styles.divider]}>
          <View style={[styles.bubble, { backgroundColor: entry.tint }]}>
            <WondrIcon name={entry.icon} size={20 * unit} />
          </View>
          <View style={styles.copy}>
            <Text style={styles.title}>{entry.title}</Text>
            <Text style={styles.subtitle}>{entry.subtitle}</Text>
          </View>
          <Text style={[styles.trailing, entry.positive && styles.positive]}>{entry.trailing}</Text>
        </View>
      ))}
    </View>
  );
}
