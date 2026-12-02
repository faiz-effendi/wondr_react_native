import { Pressable, StyleSheet } from 'react-native';

const noop = () => {};

export default function Button({ children, onPress = noop, label, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.65, transform: [{ scale: 0.98 }] },
});
