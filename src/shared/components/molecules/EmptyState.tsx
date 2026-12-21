import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, Text } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import Card from '../atoms/Card';
import IconTile from '../atoms/IconTile';
import { createFeedbackStyles } from './LoadingState';

const createStyles = (u: number) => StyleSheet.create({
  card: { padding: 16 * u, marginTop: 56 * u, paddingVertical: 24 * u, alignItems: 'center', gap: 12 * u },
  title: { color: colors.ink, fontFamily: font.bold, textAlign: 'center', fontSize: 20 * u },
});

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message: string;
  style?: StyleProp<ViewStyle>;
}

/** Card shown when a list has nothing to show. */
export default function EmptyState({ icon, title, message, style }: EmptyStateProps) {
  const { styles } = useScreenStyles(createStyles);
  const { styles: feedback } = useScreenStyles(createFeedbackStyles);
  return (
    <Card radius="panel" hairline borderColor={colors.heroBorder} style={[styles.card, style]}>
      <IconTile icon={icon} size={56} radius={18} background={colors.selected} />
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={feedback.message}>{message}</Text>
    </Card>
  );
}
