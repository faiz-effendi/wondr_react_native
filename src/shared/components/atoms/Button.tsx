import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable } from 'react-native';
import { pressedFeedback } from '../../theme/interaction';
import { noop } from '../../utils/noop';

interface ButtonProps {
  children?: ReactNode;
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export default function Button({ children, onPress = noop, label, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && pressedFeedback]}
    >
      {children}
    </Pressable>
  );
}
