import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PillButton from '@/shared/components/PillButton';
import ScreenHeader from '@/shared/components/ScreenHeader';
import StatusCard from '@/shared/components/StatusCard';
import WondrIcon from '@/shared/components/WondrIcon';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { globalStyles } from '@/shared/theme/globalStyles';
import type { CallReason } from '../../api/types';
import { callReasonOptions } from '../../callReasons';
import ReasonOption from '../../components/ReasonOption';
import { createStyles } from './styles';

interface CallReasonScreenProps {
  onBack: () => void;
  backLabel: string;
  onStart: (reason: CallReason) => void;
}

export default function CallReasonScreen({ onBack, backLabel, onStart }: CallReasonScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<CallReason | null>(null);

  function handleStart() {
    if (reason) onStart(reason);
  }

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title="Wondr call" onBack={onBack} backLabel={backLabel} />
      <ScrollView contentContainerStyle={styles.content}>
        <StatusCard label="Telepon lewat Wondr" value="Gratis" />
        <Text accessibilityRole="header" style={styles.sectionTitle}>Mau dibantu soal apa?</Text>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {callReasonOptions.map(option => (
            <ReasonOption key={option.value} option={option} selected={option.value === reason} onPress={() => setReason(option.value)} />
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 * unit }]}>
        <View style={styles.note}>
          <WondrIcon name="information-outline" size={16 * unit} color={colors.muted} />
          <Text style={styles.noteText}>Panggilan dapat direkam untuk menjaga kualitas layanan.</Text>
        </View>
        <PillButton label="Telepon Sekarang" icon="phone-outline" disabled={!reason} onPress={handleStart} />
      </View>
    </View>
  );
}
