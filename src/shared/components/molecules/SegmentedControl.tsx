import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import Button from '../atoms/Button';

// White pill with options; the active one is wider and lime (Home: Insights / Transactions / Growth).
const createStyles = (u: number) => StyleSheet.create({
  segment: {
    marginTop: 22.5 * u,
    padding: 4 * u,
    flexDirection: 'row',
    minHeight: 44 * u,
    borderRadius: 24 * u,
    backgroundColor: colors.white,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 21 * u },
  active: { flex: 1.22, backgroundColor: colors.lime },
  label: { color: colors.ink, fontFamily: font.regular, fontSize: 13.5 * u },
  labelActive: { fontFamily: font.bold },
});

interface SegmentedControlProps {
  options: string[];
  value: string;
  /** Without it a press does nothing. */
  onChange?: (option: string) => void;
}

export default function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={styles.segment}>
      {options.map(option => {
        const active = option === value;
        return (
          <Button key={option} label={option} onPress={onChange ? () => onChange(option) : undefined} style={[styles.item, active && styles.active]}>
            <Text style={[styles.label, active && styles.labelActive]}>{option}</Text>
          </Button>
        );
      })}
    </View>
  );
}
