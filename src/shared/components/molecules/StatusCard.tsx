import { StyleSheet, Text, View } from 'react-native';
import WondrIcon from '../atoms/WondrIcon';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { MciGlyphName } from '../../types';

const createStyles = (u: number) => StyleSheet.create({
  card: {
    height: 100 * u, borderRadius: 16 * u, borderWidth: 1, borderColor: colors.heroBorder, backgroundColor: colors.lighterTurquoise,
    overflow: 'hidden', paddingLeft: 20 * u, paddingTop: 18 * u,
  },
  decor: { position: 'absolute', right: -34 * u, top: -40 * u, width: 150 * u, height: 150 * u, borderRadius: 75 * u, backgroundColor: colors.lightTurquoise, opacity: 0.5 },
  shadow: { position: 'absolute', right: 18 * u, top: 19 * u, width: 64 * u, height: 64 * u, borderRadius: 32 * u, backgroundColor: colors.ink },
  badge: {
    position: 'absolute', right: 21 * u, top: 16 * u, width: 64 * u, height: 64 * u, borderRadius: 32 * u,
    backgroundColor: colors.white, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center',
  },
  value: { fontFamily: font.bold, fontSize: 32 * u, lineHeight: 40 * u, color: colors.ink, fontVariant: ['tabular-nums'] },
  label: { fontFamily: font.regular, fontSize: 15 * u, lineHeight: 22 * u, color: colors.ink, marginTop: 1 * u, marginRight: 100 * u },
});

interface StatusCardProps {
  label: string;
  value: string;
  /** Badge glyph; the call screens keep the headset. */
  icon?: MciGlyphName;
}

/** Turquoise hero card: the value, its label under it, and a round badge (FigCraft Redesain/Kartu status). */
export default function StatusCard({ label, value, icon = 'headset' }: StatusCardProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.card} accessible accessibilityLabel={`${label}, ${value}`}>
      <View style={styles.decor} />
      <View style={styles.shadow} />
      <View style={styles.badge}>
        <WondrIcon name={icon} size={32 * unit} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label} numberOfLines={1}>{label}</Text>
    </View>
  );
}
