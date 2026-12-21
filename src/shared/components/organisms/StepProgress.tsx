import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import WondrIcon from '../atoms/WondrIcon';

// Numbered steps joined by a line (report "Progres penanganan").
const createStyles = (u: number) => StyleSheet.create({
  steps: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center', gap: 7 * u },
  stepDot: {
    height: 24 * u,
    width: 24 * u,
    borderRadius: 12 * u,
    borderColor: colors.heroBorder,
    borderWidth: 1,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepActive: { backgroundColor: colors.turquoise, borderColor: colors.turquoise },
  stepNumber: { color: colors.ink, fontFamily: font.bold, fontSize: 12 * u },
  stepLine: {
    position: 'absolute',
    height: 2 * u,
    left: '50%',
    right: '-50%',
    top: 11 * u,
    backgroundColor: colors.heroBorder,
  },
  stepLineActive: { backgroundColor: colors.turquoise },
  small: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u },
});

interface StepProgressProps {
  steps: string[];
  /** 1-based. Steps before it show a check; it and the earlier ones are filled. */
  current: number;
  /** Shows a check on every step, the current one included. */
  completed?: boolean;
}

export default function StepProgress({ steps, current, completed = false }: StepProgressProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.steps}>
      {steps.map((label, index) => {
        const step = index + 1;
        return (
          <View key={label} style={styles.step} accessible accessibilityLabel={label} accessibilityState={{ selected: step === current }}>
            {step < steps.length ? <View style={[styles.stepLine, step < current && styles.stepLineActive]} /> : null}
            <View style={[styles.stepDot, step <= current && styles.stepActive]}>
              {step < current || completed ? <WondrIcon name="check" size={14 * unit} /> : <Text style={styles.stepNumber}>{step}</Text>}
            </View>
            <Text style={styles.small}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}
