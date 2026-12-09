import type { CardFlow, PinStage, SheetStep } from '@/features/card/types';
import type { CardIntent, CardStatus } from '@/shared/types';
import type { Styles } from './styles';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheetModal from '@/shared/components/BottomSheetModal';
import Button from '@/shared/components/Button';
import PinInput from '@/shared/components/PinInput';
import DigitalCard from '../../components/presentation/DigitalCard';
import MenuRow from '../../components/presentation/MenuRow';
import WondrIcon from '@/shared/components/WondrIcon';
import { cardInfo } from '../../constants/CardInfo';
import { colors } from '@/shared/theme/colors';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import { createStyles } from './styles';

const PROCESSING_MS = 1200;
const lastDigits = cardInfo.number.slice(-4);

function validatePin(pin: string): string {
  if (pin.length !== 6) return 'PIN harus 6 digit.';
  if (/^(\d)\1+$/.test(pin)) return 'PIN tidak boleh angka yang sama semua.';
  if ('0123456789'.includes(pin) || '9876543210'.includes(pin)) return 'PIN tidak boleh berurutan.';
  return '';
}

type SheetButtonVariant = 'primary' | 'secondary' | 'danger';

interface SheetButtonProps {
  label: string;
  onPress: () => void;
  variant?: SheetButtonVariant;
  disabled?: boolean;
  styles: Styles;
}

function SheetButton({ label, onPress, variant = 'primary', disabled, styles }: SheetButtonProps) {
  return (
    <Button label={label} onPress={disabled ? undefined : onPress} style={[styles.action, styles[variant], disabled && styles.disabledAction]}>
      <Text style={[styles.actionText, variant === 'danger' && styles.dangerText]}>{label}</Text>
    </Button>
  );
}

interface CardSettingsScreenProps {
  intent: CardIntent | null;
  cardStatus: CardStatus;
  onBlocked: () => void;
  onUnblocked: () => void;
  onBack: () => void;
}

export default function CardSettingsScreen({ intent, cardStatus, onBlocked, onUnblocked, onBack }: CardSettingsScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const blocked = cardStatus === 'blocked';

  const [highlight, setHighlight] = useState<CardIntent | null>(intent);
  const [flow, setFlow] = useState<CardFlow | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [step, setStep] = useState<SheetStep>('form');
  const [pinStage, setPinStage] = useState<PinStage>('new');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  const statusRef = useRef({ onBlocked, onUnblocked });
  statusRef.current = { onBlocked, onUnblocked };

  useEffect(() => {
    if (step !== 'processing') return;
    const timer = setTimeout(() => {
      if (flow === 'block') statusRef.current.onBlocked();
      if (flow === 'unblock') statusRef.current.onUnblocked();
      setStep('success');
    }, PROCESSING_MS);
    return () => clearTimeout(timer);
  }, [step, flow]);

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

  const isConfirmStage = pinStage === 'confirm';
  const currentPin = isConfirmStage ? confirmPin : pin;

  function renderSheet() {
    if (step === 'form') {
      return (
        <>
          <Text style={styles.sheetTitle}>{isConfirmStage ? 'Konfirmasi PIN Baru' : 'Buat PIN Baru'}</Text>
          <Text style={styles.sheetText}>{isConfirmStage ? 'Masukkan ulang PIN baru kamu.' : 'Masukkan 6 digit PIN untuk kartu •••• ' + lastDigits + '.'}</Text>
          <View style={styles.sheetBody}>
            <PinInput
              key={pinStage}
              value={currentPin}
              onChange={value => { setPinError(''); (isConfirmStage ? setConfirmPin : setPin)(value); }}
              error={pinError}
              label={isConfirmStage ? 'Konfirmasi PIN baru' : 'PIN baru'}
            />
          </View>
          <View style={styles.actions}>
            <SheetButton label={isConfirmStage ? 'Kembali' : 'Batal'} variant="secondary" onPress={isConfirmStage ? backFromConfirm : closeSheet} styles={styles} />
            <SheetButton label="Lanjut" onPress={submitPin} disabled={currentPin.length !== 6} styles={styles} />
          </View>
        </>
      );
    }

    if (step === 'verify') {
      const block = flow === 'block';
      const unblock = flow === 'unblock';
      return (
        <>
          <View style={[styles.statusIcon, styles.warningIcon]}><WondrIcon name={block ? 'alert-outline' : unblock ? 'credit-card-check-outline' : 'lock-reset'} size={36 * unit} /></View>
          <Text style={styles.sheetTitle}>{block ? 'Blokir kartu ini?' : unblock ? 'Buka blokir kartu ini?' : 'Konfirmasi ganti PIN?'}</Text>
          <Text style={styles.sheetText}>
            {block
              ? `Kartu •••• ${lastDigits} tidak bisa dipakai untuk transaksi sampai blokir dibuka kembali.`
              : unblock
                ? `Kartu •••• ${lastDigits} akan bisa dipakai bertransaksi lagi.`
                : `PIN kartu •••• ${lastDigits} akan diganti dengan PIN baru yang kamu buat.`}
          </Text>
          <View style={styles.actions}>
            <SheetButton label="Batal" variant="secondary" onPress={closeSheet} styles={styles} />
            <SheetButton label={block ? 'Ya, blokir' : unblock ? 'Ya, buka blokir' : 'Ya, ganti PIN'} variant={block ? 'danger' : 'primary'} onPress={() => setStep('processing')} styles={styles} />
          </View>
        </>
      );
    }

    if (step === 'processing') {
      return (
        <View style={styles.processing}>
          <ActivityIndicator size="large" color={colors.ink} />
          <Text style={styles.processingText}>Memproses…</Text>
        </View>
      );
    }

    return (
      <>
        <View style={[styles.statusIcon, styles.successIcon]}><WondrIcon name="check" size={40 * unit} /></View>
        <Text style={styles.sheetTitle}>{flow === 'block' ? 'Kartu berhasil diblokir' : flow === 'unblock' ? 'Blokir kartu berhasil dibuka' : 'PIN kartu berhasil diganti'}</Text>
        <Text style={styles.sheetText}>
          {flow === 'block'
            ? `Kartu •••• ${lastDigits} sudah tidak bisa dipakai bertransaksi.`
            : flow === 'unblock'
              ? `Kartu •••• ${lastDigits} sudah bisa dipakai bertransaksi lagi.`
              : 'Gunakan PIN baru untuk transaksi berikutnya.'}
        </Text>
        <View style={styles.actions}>
          <SheetButton label="Selesai" onPress={closeSheet} styles={styles} />
        </View>
      </>
    );
  }

  const infoRows = [
    { label: 'Rekening', value: `${cardInfo.account} · ${cardInfo.accountNumber}` },
    { label: 'Limit tarik tunai harian', value: cardInfo.dailyLimit },
    { label: 'Status', value: blocked ? 'Diblokir' : 'Aktif', danger: blocked },
  ];

  return (
    <View style={globalStyles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 * unit }]}>
        <View style={[styles.header, { paddingTop: insets.top + 12 * unit }]}>
          <Button label="Kembali ke beranda" onPress={onBack} style={styles.back}>
            <WondrIcon name="arrow-left" size={24 * unit} />
          </Button>
          <Text accessibilityRole="header" style={styles.title}>Pengaturan Kartu</Text>
        </View>

        <View style={styles.cardWrap}><DigitalCard status={cardStatus} /></View>

        <View style={styles.info}>
          {infoRows.map(({ label, value, danger }, index) => (
            <View key={label}>
              {index > 0 && <View style={styles.divider} />}
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={[styles.infoValue, danger && styles.infoValueBlocked]}>{value}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text accessibilityRole="header" style={styles.sectionTitle}>Kelola kartu</Text>
        <View style={styles.menu}>
          <MenuRow
            icon="lock-reset"
            iconColor={colors.violet}
            title="Ganti PIN Kartu"
            description={blocked ? 'Kartu terblokir tidak bisa ganti PIN' : 'Ubah PIN 6 digit'}
            disabled={blocked}
            highlighted={highlight === 'changePin' && !blocked}
            onPress={() => openFlow('changePin')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon={blocked ? 'credit-card-check-outline' : 'credit-card-lock-outline'}
            iconColor={colors.turquoise}
            title={blocked ? 'Buka Blokir Kartu' : 'Blokir Kartu'}
            description={blocked ? 'Aktifkan kembali kartu kamu' : 'Blokir sementara kartu'}
            highlighted={highlight === 'block' && !blocked}
            onPress={() => openFlow(blocked ? 'unblock' : 'block')}
          />
        </View>
      </ScrollView>

      <BottomSheetModal visible={sheetVisible} onClose={closeSheet} dismissable={step !== 'processing'}>
        {renderSheet()}
      </BottomSheetModal>
    </View>
  );
}
