import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable } from 'react-native';
import { pressedFeedback } from '../../theme/interaction';
import { noop } from '../../utils/noop';

interface ButtonProps {
  children?: ReactNode;
  onPress?: () => void;
  label?: string;
  /** Extra space around a small button that also reacts to a tap. */
  hitSlop?: number;
  style?: StyleProp<ViewStyle>;
}

export default function Button({ children, onPress = noop, label, hitSlop, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={hitSlop}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && pressedFeedback]}
    >
      {children}
    </Pressable>
  );
}
