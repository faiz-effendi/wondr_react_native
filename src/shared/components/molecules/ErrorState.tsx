import { Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import PillButton from '../atoms/PillButton';
import { createFeedbackStyles } from './LoadingState';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

/** Error message with an optional retry button. */
export default function ErrorState({ message, onRetry, retryLabel = 'Coba lagi' }: ErrorStateProps) {
  const { styles } = useScreenStyles(createFeedbackStyles);
  return (
    <View style={styles.feedback}>
      <Text accessibilityRole="alert" style={styles.message}>{message}</Text>
      {onRetry ? <PillButton label={retryLabel} variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}
