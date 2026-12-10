import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PillButton from '@/shared/components/PillButton';
import ScreenHeader from '@/shared/components/ScreenHeader';
import WondrIcon from '@/shared/components/WondrIcon';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { globalStyles } from '@/shared/theme/globalStyles';
import type { CallReason } from '../../api/types';
import { callReasonOptions } from '../../callReasons';
import { useCall } from '../../CallContext';
import ReasonOption from '../../components/ReasonOption';
import StatusCard from '../../components/StatusCard';
import { createStyles } from './styles';

interface CallReasonScreenProps {
  onBack: () => void;
  /** Called right after the call was requested; the waiting screen follows its progress. */
  onStarted: () => void;
}

/** Guest call entry (FigCraft R01/R02): the guest only picks a reason, no name or phone. */
export default function CallReasonScreen({ onBack, onStarted }: CallReasonScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { startGuestCall } = useCall();
  const [reason, setReason] = useState<CallReason | null>(null);

  function handleStart() {
    if (!reason) return;
    void startGuestCall(reason);
    onStarted();
  }

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title="Telepon CS" onBack={onBack} backLabel="Kembali ke Bantuan" />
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
