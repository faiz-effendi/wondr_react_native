import type { ReactNode } from 'react';
import type { AccessibilityRole, AccessibilityState, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import { pressedFeedback } from '../../theme/interaction';
import WondrIcon from '../atoms/WondrIcon';

const createStyles = (u: number) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 * u, paddingVertical: 19 * u, minHeight: 88 * u },
  disabled: { opacity: 0.45 },
  copy: { flex: 1, gap: 5 * u },
  title: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink },
  description: { fontFamily: font.regular, fontSize: 12 * u, color: colors.textSecondary },
});

interface ListRowProps {
  title: string;
  /** Text, or an element such as a StatusDot. */
  description?: ReactNode;
  leading?: ReactNode;
  /** Defaults to a chevron. Pass null for none. */
  trailing?: ReactNode;
  /** Rendered first, behind the content (for example a highlight). */
  underlay?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  style?: StyleProp<ViewStyle>;
  copyStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  descriptionStyle?: StyleProp<TextStyle>;
}

/** Icon, title with a description, and a trailing element. Pressable when `onPress` is set. */
export default function ListRow({
  title, description, leading, trailing, underlay, onPress, disabled = false,
  accessibilityLabel, accessibilityRole = 'button', accessibilityState, style, copyStyle, titleStyle, descriptionStyle,
}: ListRowProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const details = typeof description === 'string'
    ? description !== '' && <Text style={[styles.description, descriptionStyle]}>{description}</Text>
    : description;
  const content = (
    <>
      {underlay}
      {leading}
      <View style={[styles.copy, copyStyle]}>
        <Text style={[styles.title, titleStyle]}>{title}</Text>
        {details}
      </View>
      {trailing === undefined ? <WondrIcon name="chevron-right" size={24 * unit} /> : trailing}
    </>
  );

  if (!onPress) {
    // Not pressable: with a label the row reads as one element, as a list item.
    const a11y = accessibilityLabel ? { accessible: true, accessibilityLabel } : {};
    return <View {...a11y} style={[styles.row, disabled && styles.disabled, style]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={accessibilityState ?? (disabled ? { disabled } : undefined)}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [styles.row, disabled && styles.disabled, style, pressed && pressedFeedback]}
    >
      {content}
    </Pressable>
  );
}
