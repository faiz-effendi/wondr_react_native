import { StyleSheet, Text } from 'react-native';
import { Card, IconTile, ListRow } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import type { ListEntry } from '../data';

const createStyles = (u: number) => StyleSheet.create({
  card: { paddingHorizontal: 16 * u, paddingVertical: 4 * u },
  row: { gap: 12 * u, paddingVertical: 12 * u, minHeight: 0 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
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
  const { styles } = useScreenStyles(createStyles);

  return (
    <Card style={styles.card}>
      {entries.map((entry, index) => (
        <ListRow
          key={entry.id}
          title={entry.title}
          description={entry.subtitle}
          accessibilityLabel={`${entry.title}, ${entry.subtitle}, ${entry.trailing}`}
          leading={<IconTile icon={entry.icon} size={40} iconSize={20} radius={20} background={entry.tint} />}
          trailing={<Text style={[styles.trailing, entry.positive && styles.positive]}>{entry.trailing}</Text>}
          style={[styles.row, index > 0 && styles.divider]}
          copyStyle={styles.copy}
          titleStyle={styles.title}
          descriptionStyle={styles.subtitle}
        />
      ))}
    </Card>
  );
}
