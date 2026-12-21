import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import WondrIcon from '../atoms/WondrIcon';

const createStyles = (u: number) => StyleSheet.create({
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 12 * u, minHeight: 54 * u, paddingHorizontal: 16 * u,
    borderRadius: 14 * u, borderWidth: 1.5 * u, borderColor: colors.ink, backgroundColor: colors.white,
  },
  input: { flex: 1, fontFamily: font.regular, fontSize: 15 * u, color: colors.ink, paddingVertical: 12 * u },
});

interface SearchFieldProps extends Omit<TextInputProps, 'style'> {
  style?: StyleProp<ViewStyle>;
}

/** Outlined search input with a magnifier. */
export default function SearchField({ style, ...inputProps }: SearchFieldProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <View style={[styles.field, style]}>
      <WondrIcon name="magnify" size={24 * unit} />
      <TextInput placeholderTextColor={colors.muted} style={styles.input} {...inputProps} />
    </View>
  );
}
