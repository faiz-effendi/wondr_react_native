import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ConfirmDialog, ScreenFooter, ScreenTemplate, StatusCard, SwipeButton, WondrIcon } from '@/shared/components';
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

/** What happens after the swipe. The cards only show at the end of it, and the handle stays there until they are closed. */
type Step = 'preparing' | 'consent' | 'denied' | 'blocked';

interface CallReasonScreenProps {
  onBack: () => void;
  backLabel: string;
  /** Selected when the screen opens. */
  initialReason?: CallReason;
  /** Called after "Lanjutkan" on the recording and location card (R03), which gives the recording consent. */
  onStart: (reason: CallReason) => void;
}

export default function CallReasonScreen({ onBack, backLabel, initialReason, onStart }: CallReasonScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [reason, setReason] = useState<CallReason | null>(initialReason ?? null);
  const [step, setStep] = useState<Step | null>(null);

  useEffect(() => {
    void requestCallPermissions();
  }, []);

  const cancel = () => setStep(null);

  /** A call needs the microphone; location may stay refused. */
  async function prepareCall() {
    setStep('preparing');
    const mic = await requestMicPermission().catch(() => 'denied' as const);
    setStep(mic === 'granted' ? 'consent' : mic);
  }

  function startCall() {
    setStep('preparing');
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
          <SwipeButton
            label="Geser untuk telepon"
            disabledLabel="Pilih keperluan dulu"
            tapAgainLabel="Ketuk lagi untuk telepon"
            pendingLabel="Menyiapkan…"
            icon="phone-outline"
            disabled={!reason}
            completed={step !== null}
            onComplete={() => void prepareCall()}
          />
        </ScreenFooter>
      }
      overlay={
        <>
          <ConfirmDialog
            visible={step === 'consent'}
            title={PRE_CALL_CONSENT.title}
            message={PRE_CALL_CONSENT.body}
            confirmLabel="Lanjutkan"
            density="compact"
            onConfirm={startCall}
            onCancel={cancel}
          />
          <MicPermissionDialog
            status={step === 'denied' || step === 'blocked' ? step : null}
            onAskAgain={() => void prepareCall()}
            onClose={cancel}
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
