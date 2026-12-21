import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { PillButton, PinInput, SheetMessage } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { cardInfo, maskedCard } from '../cardInfo';
import type { CardFlow, PinStage, SheetStep } from '../types';

const maskedNumber = maskedCard(cardInfo.number);

const createStyles = (u: number) => StyleSheet.create({
  sheetAction: { flex: 1 },
  processing: { alignItems: 'center', paddingVertical: 24 * u, gap: 16 * u },
  processingText: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink },
});

interface CardSheetContentProps {
  step: SheetStep;
  flow: CardFlow | null;
  pinStage: PinStage;
  pin: string;
  confirmPin: string;
  pinError: string;
  onPinChange: (value: string) => void;
  onSubmitPin: () => void;
  onBackFromConfirm: () => void;
  onClose: () => void;
  /** "Ya, …" on the verify step: starts processing. */
  onConfirm: () => void;
}

/** One step of the card bottom sheet: PIN form, verify, processing or success. */
export default function CardSheetContent({
  step, flow, pinStage, pin, confirmPin, pinError, onPinChange, onSubmitPin, onBackFromConfirm, onClose, onConfirm,
}: CardSheetContentProps) {
  const { styles } = useScreenStyles(createStyles);
  const isConfirmStage = pinStage === 'confirm';
  const currentPin = isConfirmStage ? confirmPin : pin;

  if (step === 'form') {
    return (
      <SheetMessage
        title={isConfirmStage ? 'Konfirmasi PIN Baru' : 'Buat PIN Baru'}
        message={isConfirmStage ? 'Masukkan ulang PIN baru kamu.' : `Masukkan 6 digit PIN untuk kartu ${maskedNumber}.`}
        actions={
          <>
            <PillButton label={isConfirmStage ? 'Kembali' : 'Batal'} variant="secondary" onPress={isConfirmStage ? onBackFromConfirm : onClose} style={styles.sheetAction} />
            <PillButton label="Lanjut" onPress={onSubmitPin} disabled={currentPin.length !== 6} style={styles.sheetAction} />
          </>
        }
      >
        <PinInput
          key={pinStage}
          value={currentPin}
          onChange={onPinChange}
          error={pinError}
          label={isConfirmStage ? 'Konfirmasi PIN baru' : 'PIN baru'}
        />
      </SheetMessage>
    );
  }

  if (step === 'verify') {
    const block = flow === 'block';
    const unblock = flow === 'unblock';
    return (
      <SheetMessage
        icon={block ? 'alert-outline' : unblock ? 'credit-card-check-outline' : 'lock-reset'}
        tone="warning"
        title={block ? 'Blokir kartu ini?' : unblock ? 'Buka blokir kartu ini?' : 'Konfirmasi ganti PIN?'}
        message={
          block
            ? `Kartu ${maskedNumber} tidak bisa dipakai untuk transaksi sampai blokir dibuka kembali.`
            : unblock
              ? `Kartu ${maskedNumber} akan bisa dipakai bertransaksi lagi.`
              : `PIN kartu ${maskedNumber} akan diganti dengan PIN baru yang kamu buat.`
        }
        actions={
          <>
            <PillButton label="Batal" variant="secondary" onPress={onClose} style={styles.sheetAction} />
            <PillButton label={block ? 'Ya, blokir' : unblock ? 'Ya, buka blokir' : 'Ya, ganti PIN'} variant={block ? 'danger' : 'primary'} onPress={onConfirm} style={styles.sheetAction} />
          </>
        }
      />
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
    <SheetMessage
      icon="check"
      iconSize={40}
      tone="success"
      title={flow === 'block' ? 'Kartu berhasil diblokir' : flow === 'unblock' ? 'Blokir kartu berhasil dibuka' : 'PIN kartu berhasil diganti'}
      message={
        flow === 'block'
          ? `Kartu ${maskedNumber} sudah tidak bisa dipakai bertransaksi.`
          : flow === 'unblock'
            ? `Kartu ${maskedNumber} sudah bisa dipakai bertransaksi lagi.`
            : 'Gunakan PIN baru untuk transaksi berikutnya.'
      }
      actions={<PillButton label="Selesai" onPress={onClose} style={styles.sheetAction} />}
    />
  );
}
