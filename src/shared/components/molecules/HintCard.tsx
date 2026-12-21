import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import IconTile from '../atoms/IconTile';

const createStyles = (u: number) => StyleSheet.create({
  hint: {
    flexDirection: 'row', alignItems: 'center', gap: 12 * u, padding: 14 * u, borderRadius: 20 * u,
    borderWidth: 1, borderColor: colors.heroBorder, backgroundColor: colors.selected,
  },
  text: { flex: 1, color: colors.ink, fontFamily: font.demi, fontSize: 15 * u, lineHeight: 20 * u },
});

/** Turquoise tip card: icon tile and one sentence. */
export default function HintCard({ icon, text, style }: { icon: IconName; text: string; style?: StyleProp<ViewStyle> }) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={[styles.hint, style]}>
      <IconTile icon={icon} background={colors.lighterTurquoise} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}
