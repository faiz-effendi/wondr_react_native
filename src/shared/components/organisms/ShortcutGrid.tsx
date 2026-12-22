import type { Shortcut } from '../../types';
import { StyleSheet, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import ShortcutTile from '../molecules/ShortcutTile';

interface ShortcutGridProps {
  items: Shortcut[];
}

export default function ShortcutGrid({ items }: ShortcutGridProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.grid}>
      {items.map(({ label, icon, color, onPress }) => (
        <ShortcutTile key={label} icon={icon} label={label} color={color} onPress={onPress} accessibilityLabel={label.replace('\n', ' ')} style={styles.item} />
      ))}
    </View>
  );
}

const createStyles = (u: number) => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 * u, marginHorizontal: -4 * u },
  item: { width: '25%' },
});
