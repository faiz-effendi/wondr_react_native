import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';

const createStyles = (u: number) => StyleSheet.create({
  footer: { paddingHorizontal: 24 * u, paddingTop: 12 * u, backgroundColor: colors.white },
});

interface ScreenFooterProps {
  children: ReactNode;
  /** Space between the footer's children, in design units. Screens keep their current value. */
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

/** White button area pinned to the bottom, above the bottom safe area. */
export default function ScreenFooter({ children, gap = 12, style }: ScreenFooterProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { gap: gap * unit, paddingBottom: insets.bottom + 16 * unit }, style]}>
      {children}
    </View>
  );
}
