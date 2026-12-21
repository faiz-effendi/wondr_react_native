import type { CardFlow, PinStage, SheetStep } from '../../types';
import type { CardIntent, CardStatus } from '@/shared/types';
import { useState } from 'react';
import { View } from 'react-native';
import { BottomSheetModal, ScreenTemplate } from '@/shared/components';
import DigitalCard from '../../components/DigitalCard';
import CardInfoPanel from '../../components/CardInfoPanel';
import CardMenu from '../../components/CardMenu';
import CardSheetContent from '../../components/CardSheetContent';
import { validatePin } from '../../pinRules';
import useLatestRef from '@/shared/hooks/useLatestRef';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import useTimeout from '@/shared/hooks/useTimeout';
import { createStyles } from './styles';

const PROCESSING_MS = 1200;

interface CardSettingsScreenProps {
  intent: CardIntent | null;
  cardStatus: CardStatus;
  onBlocked: () => void;
  onUnblocked: () => void;
  onBack: () => void;
}

export default function CardSettingsScreen({ intent, cardStatus, onBlocked, onUnblocked, onBack }: CardSettingsScreenProps) {
  const { styles } = useScreenStyles(createStyles);
  const blocked = cardStatus === 'blocked';

  const [highlight, setHighlight] = useState<CardIntent | null>(intent);
  const [flow, setFlow] = useState<CardFlow | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [step, setStep] = useState<SheetStep>('form');
  const [pinStage, setPinStage] = useState<PinStage>('new');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  const status = useLatestRef({ onBlocked, onUnblocked });
  const processing = useTimeout();

  function startProcessing() {
    setStep('processing');
    processing.set(() => {
      if (flow === 'block') status.current.onBlocked();
      if (flow === 'unblock') status.current.onUnblocked();
      setStep('success');
    }, PROCESSING_MS);
  }

  function openFlow(next: CardFlow) {
    setHighlight(null);
    setPin('');
    setConfirmPin('');
    setPinError('');
    setPinStage('new');
    setFlow(next);
    setStep(next === 'changePin' ? 'form' : 'verify');
    setSheetVisible(true);
  }

  function closeSheet() {
    if (step === 'processing') return;
    setSheetVisible(false);
  }

  function submitPin() {
    if (pinStage === 'new') {
      const message = validatePin(pin);
      if (message) return setPinError(message);
      setPinError('');
      setPinStage('confirm');
      return;
    }
    if (confirmPin !== pin) return setPinError('PIN tidak sama. Coba lagi.');
    setPinError('');
    setStep('verify');
  }

  function backFromConfirm() {
    setConfirmPin('');
    setPinError('');
    setPinStage('new');
  }

  return (
    <ScreenTemplate
      title="Pengaturan Kartu"
      onBack={onBack}
      backLabel="Kembali ke beranda"
      headerVariant="large"
      headerPlacement="scroll"
      headerBackHeight={18}
      headerStyle={styles.header}
      contentContainerStyle={styles.content}
      overlay={
        <BottomSheetModal visible={sheetVisible} onClose={closeSheet} dismissable={step !== 'processing'}>
          <CardSheetContent
            step={step}
            flow={flow}
            pinStage={pinStage}
            pin={pin}
            confirmPin={confirmPin}
            pinError={pinError}
            onPinChange={value => { setPinError(''); (pinStage === 'confirm' ? setConfirmPin : setPin)(value); }}
            onSubmitPin={submitPin}
            onBackFromConfirm={backFromConfirm}
            onClose={closeSheet}
            onConfirm={startProcessing}
          />
        </BottomSheetModal>
      }
    >
      <View style={styles.cardWrap}><DigitalCard status={cardStatus} /></View>

      <CardInfoPanel blocked={blocked} />

      <CardMenu blocked={blocked} highlight={highlight} onOpenFlow={openFlow} />
    </ScreenTemplate>
  );
}
