import { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import useScreenStyles from '../../hooks/useScreenStyles';
import useTimeout from '../../hooks/useTimeout';

const LENGTH = 6;

const createStyles = (u: number) => StyleSheet.create({
  wrap: { alignItems: 'center' },
  row: { flexDirection: 'row', gap: 10 * u },
  box: {
    width: 44 * u, height: 54 * u, borderRadius: 14 * u, borderWidth: 1, borderColor: colors.divider,
    backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },
  boxActive: { borderWidth: 1.5 * u, borderColor: colors.ink },
  boxError: { borderWidth: 1.5 * u, borderColor: colors.dangerText },
  dot: { width: 12 * u, height: 12 * u, borderRadius: 6 * u, backgroundColor: colors.ink },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  error: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: 18 * u, color: colors.dangerText, marginTop: 12 * u, textAlign: 'center' },
});

interface PinInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
  label?: string;
}

export default function PinInput({ value, onChange, error, autoFocus = true, label = 'PIN' }: PinInputProps) {
  const { styles } = useScreenStyles(createStyles);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const timeout = useTimeout();

  useEffect(() => {
    if (!autoFocus) return undefined;
    timeout.set(() => inputRef.current?.focus(), 350);
    return timeout.clear;
  }, [autoFocus, timeout]);

  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Isi ${label}`} onPress={() => inputRef.current?.focus()} style={styles.row}>
        {Array.from({ length: LENGTH }, (_, index) => (
          <View key={index} style={[styles.box, index === value.length && !error && styles.boxActive, !!error && styles.boxError]}>
            {index < value.length && <View style={styles.dot} />}
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={inputRef}
        accessibilityLabel={label}
        value={value}
        onChangeText={text => onChange(text.replace(/\D/g, '').slice(0, LENGTH))}
        keyboardType="number-pad"
        maxLength={LENGTH}
        secureTextEntry
        caretHidden
        style={styles.hidden}
      />
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}
