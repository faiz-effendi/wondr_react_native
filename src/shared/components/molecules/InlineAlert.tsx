import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import WondrIcon from '../atoms/WondrIcon';

const createStyles = (u: number) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 * u },
  fill: { flex: 1 },
  text: { color: colors.dangerText, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u },
  box: { padding: 14 * u, gap: 4 * u, borderRadius: 14 * u, backgroundColor: colors.rose },
  boxTitle: { color: colors.dangerText, fontFamily: font.bold, fontSize: 15 * u },
  boxBody: { color: colors.dangerText, fontFamily: font.regular, fontSize: 14 * u, lineHeight: 19 * u },
});

interface InlineAlertProps {
  message: string;
  title?: string;
  /** 'text': red line (with an optional icon). 'box': rose box with a title. */
  appearance?: 'text' | 'box';
  icon?: boolean;
  /** Announce to screen readers (alert role, polite live region). */
  announce?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

/** Error message under a form or a list. */
export default function InlineAlert({ message, title, appearance = 'text', icon = false, announce = true, style, textStyle }: InlineAlertProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const a11y = announce ? ({ accessibilityRole: 'alert', accessibilityLiveRegion: 'polite' } as const) : {};

  if (appearance === 'box') {
    return (
      <View {...a11y} style={[styles.box, style]}>
        {title ? <Text style={styles.boxTitle}>{title}</Text> : null}
        <Text style={[styles.boxBody, textStyle]}>{message}</Text>
      </View>
    );
  }
  if (!icon) return <Text {...a11y} style={[styles.text, style, textStyle]}>{message}</Text>;
  return (
    <View {...a11y} style={[styles.row, style]}>
      <WondrIcon name="alert-circle-outline" size={16 * unit} color={colors.dangerText} />
      <Text style={[styles.text, styles.fill, textStyle]}>{message}</Text>
    </View>
  );
}
