import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ConfirmDialog, PillButton, ScreenFooter, ScreenTemplate, StatusCard, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import type { CallReason } from '../../api/types';
import { callReasonOptions } from '../../callReasons';
import MicPermissionDialog from '../../components/MicPermissionDialog';
import { PRE_CALL_CONSENT } from '../../consentText';
import ReasonOption from '../../components/ReasonOption';
import { requestCallPermissions } from '../../services/callPermissions';
import { requestMicPermission } from '../../services/micPermission';
import { createStyles } from './styles';

interface CallReasonScreenProps {
  onBack: () => void;
  backLabel: string;
  /** Called after "Lanjutkan" on the recording and location card (R03), which gives the recording consent. */
  onStart: (reason: CallReason) => void;
}

export default function CallReasonScreen({ onBack, backLabel, onStart }: CallReasonScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [reason, setReason] = useState<CallReason | null>(null);
  const [card, setCard] = useState<'consent' | 'denied' | 'blocked' | null>(null);

  useEffect(() => {
    void requestCallPermissions();
  }, []);

  const closeCard = () => setCard(null);

  /** A call needs the microphone; location may stay refused. */
  async function prepareCall() {
    closeCard();
    const mic = await requestMicPermission();
    setCard(mic === 'granted' ? 'consent' : mic);
  }

  function startCall() {
    closeCard();
    if (reason) onStart(reason);
  }

  return (
    <ScreenTemplate
      title="Wondr call"
      onBack={onBack}
      backLabel={backLabel}
      contentContainerStyle={styles.content}
      footer={
        <ScreenFooter gap={17}>
          <View style={styles.note}>
            <WondrIcon name="information-outline" size={16 * unit} color={colors.muted} />
            <Text style={styles.noteText}>Panggilan dapat direkam untuk menjaga kualitas layanan.</Text>
          </View>
          <PillButton label="Telepon Sekarang" icon="phone-outline" disabled={!reason} onPress={() => void prepareCall()} />
        </ScreenFooter>
      }
      overlay={
        <>
          <ConfirmDialog
            visible={card === 'consent'}
            title={PRE_CALL_CONSENT.title}
            message={PRE_CALL_CONSENT.body}
            confirmLabel="Lanjutkan"
            density="compact"
            onConfirm={startCall}
            onCancel={closeCard}
          />
          <MicPermissionDialog
            status={card === 'consent' ? null : card}
            onAskAgain={() => void prepareCall()}
            onClose={closeCard}
          />
        </>
      }
    >
      <StatusCard label="Telepon lewat Wondr" value="Gratis" />
      <Text accessibilityRole="header" style={styles.sectionTitle}>Mau dibantu soal apa?</Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {callReasonOptions.map(option => (
          <ReasonOption key={option.value} option={option} selected={option.value === reason} onPress={() => setReason(option.value)} />
        ))}
      </View>
    </ScreenTemplate>
  );
}
