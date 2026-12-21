import type { ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';

// Outcome screen body: illustration, centred title and message (call failed / busy, R10 and R11).
const createStyles = (u: number) => StyleSheet.create({
  illustration: { marginTop: 44 * u },
  title: {
    fontFamily: font.bold,
    fontSize: 24 * u,
    lineHeight: 32 * u,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 9 * u,
  },
  body: {
    fontFamily: font.regular,
    fontSize: 16 * u,
    lineHeight: 22 * u,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 8 * u,
    paddingHorizontal: 8 * u,
  },
});

interface ResultViewProps {
  illustration: ReactNode;
  title: string;
  body: string;
  /** Read the body out as an alert when it appears. */
  announceBody?: boolean;
  /** Rendered after the body. */
  children?: ReactNode;
  illustrationStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  bodyStyle?: StyleProp<TextStyle>;
}

/** Place it inside a centred scroll area. */
export default function ResultView({
  illustration, title, body, announceBody = true, children, illustrationStyle, titleStyle, bodyStyle,
}: ResultViewProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <>
      <View style={[styles.illustration, illustrationStyle]}>{illustration}</View>
      <Text accessibilityRole="header" style={[styles.title, titleStyle]}>{title}</Text>
      <Text accessibilityRole={announceBody ? 'alert' : undefined} style={[styles.body, bodyStyle]}>{body}</Text>
      {children}
    </>
  );
}
