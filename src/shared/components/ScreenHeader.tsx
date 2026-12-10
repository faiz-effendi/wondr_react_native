import { Pressable, StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../hooks/useScreenStyles';
import { colors } from '../theme/colors';
import { font } from '../theme/fonts';
import WondrIcon from './WondrIcon';

const createStyles = (u: number) => StyleSheet.create({
  header: { minHeight: 52 * u, flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingHorizontal: 24 * u },
  title: { flexShrink: 1, fontFamily: font.bold, fontSize: 24 * u, lineHeight: 32 * u, color: colors.ink },
  pressed: { opacity: 0.6 },
});

interface ScreenHeaderProps {
  title: string;
  /** Without it the back arrow is hidden. */
  onBack?: () => void;
  backLabel?: string;
}

/** Back arrow + large bold title, as on wondr's inner pages. */
export default function ScreenHeader({ title, onBack, backLabel = 'Kembali' }: ScreenHeaderProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel={backLabel} hitSlop={12 * unit} onPress={onBack} style={({ pressed }) => pressed && styles.pressed}>
          <WondrIcon name="arrow-left" size={24 * unit} />
        </Pressable>
      ) : null}
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    </View>
  );
}
