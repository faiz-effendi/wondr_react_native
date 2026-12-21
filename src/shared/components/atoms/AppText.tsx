import type { TextProps } from 'react-native';
import { StyleSheet, Text } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import type { TypeVariant } from '../../theme/typography';
import { scaledType } from '../../theme/typography';

const createStyles = (u: number) => StyleSheet.create({
  display: scaledType('display', u),
  headline: scaledType('headline', u),
  title: scaledType('title', u),
  section: scaledType('section', u),
  subtitle: scaledType('subtitle', u),
  label: scaledType('label', u),
  body: scaledType('body', u),
  bodySmall: scaledType('bodySmall', u),
  note: scaledType('note', u),
  caption: scaledType('caption', u),
});

interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  color?: string;
}

/** Text in one of the type-scale variants. `style` is merged last. */
export default function AppText({ variant = 'body', color = colors.ink, style, ...textProps }: AppTextProps) {
  const { styles } = useScreenStyles(createStyles);
  return <Text {...textProps} style={[styles[variant], { color }, style]} />;
}
