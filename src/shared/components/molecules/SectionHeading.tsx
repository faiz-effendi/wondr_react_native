import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { scaledType } from '../../theme/typography';
import Button from '../atoms/Button';

const createStyles = (u: number) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...scaledType('section', u), color: colors.ink },
});

interface SectionHeadingProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  actionStyle?: StyleProp<ViewStyle>;
  actionTextStyle?: StyleProp<TextStyle>;
}

/** Section title with an optional action link on the right. */
export default function SectionHeading({ title, actionLabel, onAction, style, titleStyle, actionStyle, actionTextStyle }: SectionHeadingProps) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={[styles.row, style]}>
      <Text accessibilityRole="header" style={[styles.title, titleStyle]}>{title}</Text>
      {actionLabel ? (
        <Button label={`${actionLabel} ${title}`} onPress={onAction} style={actionStyle}>
          <Text style={actionTextStyle}>{actionLabel}</Text>
        </Button>
      ) : null}
    </View>
  );
}
