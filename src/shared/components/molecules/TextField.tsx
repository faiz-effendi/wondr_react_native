import { useState } from 'react';
import type { ComponentRef, Ref } from 'react';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import Button from '../atoms/Button';
import WondrIcon from '../atoms/WondrIcon';

const createStyles = (u: number) => StyleSheet.create({
  field: { gap: 8 * u },
  label: { color: colors.ink, fontFamily: font.demi, fontSize: 16 * u },
  input: {
    minHeight: 50 * u, paddingHorizontal: 16 * u, paddingVertical: 10 * u,
    borderWidth: 1.5, borderColor: colors.line, borderRadius: 14 * u,
    color: colors.ink, fontFamily: font.regular, fontSize: 15 * u,
  },
  inputError: { borderColor: colors.danger },
  // Keeps the text clear of the eye.
  inputSecret: { paddingRight: 52 * u },
  eye: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 50 * u, alignItems: 'center', justifyContent: 'center' },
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

/**
 * Labelled outlined text input of the wondr redesign (same look as "Cek laporan"). With `secureTextEntry` the text is
 * hidden until the user taps the eye.
 */
export default function TextField({ label, inputRef, accessibilityLabel, error = false, helperText, secureTextEntry = false, style, ...inputProps }: TextFieldProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          ref={inputRef}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={secureTextEntry && !revealed}
          style={[styles.input, secureTextEntry && styles.inputSecret, error && styles.inputError]}
          {...inputProps}
        />
        {secureTextEntry ? (
          <Button
            label={`${revealed ? 'Sembunyikan' : 'Tampilkan'} ${label.toLowerCase()}`}
            onPress={() => setRevealed(shown => !shown)}
            style={styles.eye}
          >
            <WondrIcon name={revealed ? 'eye-off-outline' : 'eye-outline'} size={22 * unit} color={colors.textSecondary} />
          </Button>
        ) : null}
      </View>
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}
