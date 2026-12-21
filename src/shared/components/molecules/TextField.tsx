import type { ComponentRef, Ref } from 'react';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';

const createStyles = (u: number) => StyleSheet.create({
  field: { gap: 8 * u },
  label: { color: colors.ink, fontFamily: font.demi, fontSize: 16 * u },
  input: {
    minHeight: 50 * u, paddingHorizontal: 16 * u, paddingVertical: 10 * u,
    borderWidth: 1.5, borderColor: colors.line, borderRadius: 14 * u,
    color: colors.ink, fontFamily: font.regular, fontSize: 15 * u,
  },
  inputError: { borderColor: colors.danger },
  helper: { color: colors.textSecondary, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 20 * u },
});

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'ref'> {
  label: string;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  /** Red outline (colors.danger). */
  error?: boolean;
  /** Grey text under the input. */
  helperText?: string;
  /** Container style, for example a top margin. */
  style?: StyleProp<ViewStyle>;
}

/** Labelled outlined text input of the wondr redesign (same look as "Cek laporan"). */
export default function TextField({ label, inputRef, accessibilityLabel, error = false, helperText, style, ...inputProps }: TextFieldProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={inputRef}
        accessibilityLabel={accessibilityLabel ?? label}
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, error && styles.inputError]}
        {...inputProps}
      />
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}
