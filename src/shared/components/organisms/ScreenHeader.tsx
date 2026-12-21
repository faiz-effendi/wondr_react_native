import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import WondrIcon from '../atoms/WondrIcon';
import { pressedFeedback } from '../../theme/interaction';

const createStyles = (u: number) => StyleSheet.create({
  header: { minHeight: 52 * u, flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingHorizontal: 24 * u },
  title: { flexShrink: 1, fontFamily: font.bold, fontSize: 24 * u, lineHeight: 32 * u, color: colors.ink },
  right: { marginLeft: 'auto' },
});

interface ScreenHeaderProps {
  title: string;
  /** Without it the back arrow is hidden. */
  onBack?: () => void;
  backLabel?: string;
  /** Pinned to the end of the row (e.g. a help button). */
  right?: ReactNode;
}

/** Back arrow + large bold title, as on wondr's inner pages. */
export default function ScreenHeader({ title, onBack, backLabel = 'Kembali', right }: ScreenHeaderProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel={backLabel} hitSlop={12 * unit} onPress={onBack} style={({ pressed }) => pressed && pressedFeedback}>
          <WondrIcon name="arrow-left" size={24 * unit} />
        </Pressable>
      ) : null}
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}
