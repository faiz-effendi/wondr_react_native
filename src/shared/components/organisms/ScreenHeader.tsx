import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import { pressedFeedback } from '../../theme/interaction';
import Button from '../atoms/Button';
import WondrIcon from '../atoms/WondrIcon';

const createStyles = (u: number) => StyleSheet.create({
  header: { minHeight: 52 * u, flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingHorizontal: 24 * u },
  title: { flexShrink: 1, fontFamily: font.bold, fontSize: 24 * u, lineHeight: 32 * u, color: colors.ink },
  right: { marginLeft: 'auto' },
  large: { backgroundColor: colors.grey, paddingHorizontal: 24 * u, paddingBottom: 24 * u },
  largeBack: { width: 48 * u, justifyContent: 'center', marginLeft: -6 * u },
  largeTitle: { fontFamily: font.bold, fontSize: 26 * u, lineHeight: 36 * u, color: colors.ink, marginTop: 24 * u },
});

interface ScreenHeaderProps {
  title: string;
  /** Without it the back arrow is hidden. */
  onBack?: () => void;
  backLabel?: string;
  /** Pinned to the end of the row (e.g. a help button). Default variant only. */
  right?: ReactNode;
  /** 'large': grey block with the back arrow on its own row and a 26/36 title below (Bantuan, Pengaturan Kartu). */
  variant?: 'default' | 'large';
  /** Large only: the top safe-area inset; the block adds 12 above the arrow. */
  topInset?: number;
  /** Large only: height of the back button row (design units). */
  backHeight?: number;
  /** Large only: content under the title, for example a search field. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Back arrow + large bold title, as on wondr's inner pages. */
export default function ScreenHeader({
  title, onBack, backLabel = 'Kembali', right, variant = 'default', topInset = 0, backHeight = 28, children, style,
}: ScreenHeaderProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  if (variant === 'large') {
    return (
      <View style={[styles.large, { paddingTop: topInset + 12 * unit }, style]}>
        {onBack ? (
          <Button label={backLabel} onPress={onBack} style={[styles.largeBack, { height: backHeight * unit }]}>
            <WondrIcon name="arrow-left" size={24 * unit} />
          </Button>
        ) : null}
        <Text accessibilityRole="header" style={styles.largeTitle}>{title}</Text>
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.header, style]}>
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
