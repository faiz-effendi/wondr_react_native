import { useState } from 'react';
import { Text, View } from 'react-native';
import { PillButton, ScreenFooter, ScreenTemplate, StatusCard, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import type { CallReason } from '../../api/types';
import { callReasonOptions } from '../../callReasons';
import ConsentDialog from '../../components/ConsentDialog';
import { PRE_CALL_CONSENT } from '../../consentText';
import type { ConsentDecision } from '../../types';
import ReasonOption from '../../components/ReasonOption';
import { createStyles } from './styles';

interface CallReasonScreenProps {
  onBack: () => void;
  backLabel: string;
  /** Called after the recording-consent dialog (R03); declining still places the call. */
  onStart: (reason: CallReason, consent: ConsentDecision) => void;
}

export default function CallReasonScreen({ onBack, backLabel, onStart }: CallReasonScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [reason, setReason] = useState<CallReason | null>(null);
  const [askConsent, setAskConsent] = useState(false);

  function answer(consent: ConsentDecision) {
    setAskConsent(false);
    if (reason) onStart(reason, consent);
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
          <PillButton label="Telepon Sekarang" icon="phone-outline" disabled={!reason} onPress={() => setAskConsent(true)} />
        </ScreenFooter>
      }
      overlay={
        <ConsentDialog
          visible={askConsent}
          text={PRE_CALL_CONSENT.body}
          onAccept={() => answer('GIVEN')}
          onDecline={() => answer('DECLINED')}
          onDismiss={() => setAskConsent(false)}
        />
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
