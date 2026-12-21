import { StyleSheet, View } from 'react-native';
import { IconTile, ListRow } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import type { CallReasonOption } from '../callReasons';

const createStyles = (u: number) => StyleSheet.create({
  option: {
    minHeight: 68 * u, borderRadius: 16 * u, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.white,
    flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingLeft: 12 * u, paddingRight: 16 * u, paddingVertical: 8 * u,
  },
  selected: { borderWidth: 2, borderColor: colors.tealIcon, backgroundColor: colors.selected, paddingLeft: 11 * u, paddingRight: 15 * u },
  copy: { flex: 1, gap: 2 * u },
  title: { fontFamily: font.demi, fontSize: 15 * u, lineHeight: 19 * u, color: colors.ink },
  description: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: 15 * u, color: colors.textSecondary },
  radio: {
    width: 22 * u, height: 22 * u, borderRadius: 11 * u, borderWidth: 2, borderColor: colors.outline, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  radioOn: { borderColor: colors.tealIcon, backgroundColor: colors.tealIcon },
  dot: { width: 10 * u, height: 10 * u, borderRadius: 5 * u, backgroundColor: colors.white },
});

interface ReasonOptionProps {
  option: CallReasonOption;
  selected: boolean;
  onPress: () => void;
}

export default function ReasonOption({ option, selected, onPress }: ReasonOptionProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <ListRow
      title={option.label}
      description={option.description}
      accessibilityRole="radio"
      accessibilityLabel={`${option.label}. ${option.description}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      leading={<IconTile icon={option.icon} size={44} iconSize={24} radius={14} background={option.tint} />}
      trailing={
        <View style={[styles.radio, selected && styles.radioOn]}>
          {selected ? <View style={styles.dot} /> : null}
        </View>
      }
      style={[styles.option, selected && styles.selected]}
      copyStyle={styles.copy}
      titleStyle={styles.title}
      descriptionStyle={styles.description}
    />
  );
}
