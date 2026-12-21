import type { Shortcut } from '../../types';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import useScreenStyles from '../../hooks/useScreenStyles';
import Button from '../atoms/Button';
import IconTile from '../atoms/IconTile';

interface ShortcutGridProps {
  items: Shortcut[];
}

export default function ShortcutGrid({ items }: ShortcutGridProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.grid}>
      {items.map(({ label, icon, color }) => (
        <Button key={label} label={label.replace('\n', ' ')} style={styles.item}>
          <IconTile
            icon={icon}
            size={56}
            iconSize={26}
            radius={16}
            background={color ?? colors.white}
            border={color ? undefined : colors.outline}
            style={color ? undefined : { borderWidth: unit }}
          />
          <Text style={styles.label}>{label}</Text>
        </Button>
      ))}
    </View>
  );
}

const createStyles = (u: number) => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 * u, marginHorizontal: -4 * u },
  item: { width: '25%', alignItems: 'center', gap: 5 * u },
  label: { color: colors.ink, fontFamily: font.demi, fontSize: 12 * u, lineHeight: 14.7 * u, textAlign: 'center' },
});
