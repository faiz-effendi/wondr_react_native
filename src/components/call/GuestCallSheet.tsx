import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import BottomSheetModal from '@/shared/components/BottomSheetModal';
import Button from '@/shared/components/Button';
import { callReasonOptions } from '../../constants/CallReasons';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import type { CallReason } from '../../services/api/types';
import type { GuestCallForm } from '../../services/call/types';

const PHONE_PATTERN = /^(\+62|62|0)8\d{7,12}$/;

const createStyles = (u: number) => StyleSheet.create({
  title: { fontFamily: font.bold, fontSize: 22 * u, lineHeight: 28 * u, color: colors.ink, textAlign: 'center' },
  subtitle: { fontFamily: font.regular, fontSize: 14 * u, lineHeight: 21 * u, color: colors.textSecondary, textAlign: 'center', marginTop: 8 * u },
  label: { fontFamily: font.demi, fontSize: 13 * u, color: colors.ink, marginTop: 20 * u, marginBottom: 8 * u },
  input: {
    minHeight: 50 * u, borderRadius: 14 * u, borderWidth: 1.5 * u, borderColor: colors.line,
    paddingHorizontal: 16 * u, fontFamily: font.regular, fontSize: 15 * u, color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  error: { fontFamily: font.regular, fontSize: 12 * u, color: colors.dangerText, marginTop: 6 * u },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 * u },
  chip: { paddingHorizontal: 14 * u, paddingVertical: 9 * u, borderRadius: 20 * u, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.turquoise, borderColor: colors.turquoise },
  chipText: { fontFamily: font.demi, fontSize: 13 * u, color: colors.ink },
  submit: { marginTop: 28 * u, minHeight: 48 * u, borderRadius: 28 * u, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.turquoise },
  submitText: { fontFamily: font.demi, fontSize: 14 * u, color: colors.ink },
});

interface GuestCallSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (form: GuestCallForm) => void;
}

export default function GuestCallSheet({ visible, onClose, onSubmit }: GuestCallSheetProps) {
  const { styles } = useScreenStyles(createStyles);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState<CallReason>('GENERAL');
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  useEffect(() => {
    if (!visible) {
      setNameError('');
      setPhoneError('');
    }
  }, [visible]);

  function handleSubmit() {
    const guestName = name.trim();
    const guestPhone = phone.trim();
    const nextNameError = guestName.length < 1 || guestName.length > 100 ? 'Nama wajib diisi.' : '';
    const nextPhoneError = guestPhone && (guestPhone.length > 20 || !PHONE_PATTERN.test(guestPhone)) ? 'Nomor HP tidak valid.' : '';
    setNameError(nextNameError);
    setPhoneError(nextPhoneError);
    if (nextNameError || nextPhoneError) return;
    onSubmit({ guestName, guestPhone: guestPhone || null, callReason: reason });
  }

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <Text style={styles.title}>Telepon CS</Text>
      <Text style={styles.subtitle}>Isi data singkat agar CS bisa membantumu lebih cepat.</Text>

      <Text style={styles.label}>Nama</Text>
      <TextInput
        accessibilityLabel="Nama"
        value={name}
        onChangeText={setName}
        placeholder="Nama lengkap"
        placeholderTextColor={colors.muted}
        maxLength={100}
        autoCapitalize="words"
        style={[styles.input, !!nameError && styles.inputError]}
      />
      {!!nameError && <Text accessibilityRole="alert" style={styles.error}>{nameError}</Text>}

      <Text style={styles.label}>Nomor HP (opsional)</Text>
      <TextInput
        accessibilityLabel="Nomor HP"
        value={phone}
        onChangeText={setPhone}
        placeholder="08xxxxxxxxxx"
        placeholderTextColor={colors.muted}
        keyboardType="phone-pad"
        maxLength={20}
        style={[styles.input, !!phoneError && styles.inputError]}
      />
      {!!phoneError && <Text accessibilityRole="alert" style={styles.error}>{phoneError}</Text>}

      <Text style={styles.label}>Keperluan</Text>
      <View style={styles.chips}>
        {callReasonOptions.map(option => {
          const active = option.value === reason;
          return (
            <Button key={option.value} label={option.label} onPress={() => setReason(option.value)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={styles.chipText}>{option.label}</Text>
            </Button>
          );
        })}
      </View>

      <Button label="Mulai panggilan" onPress={handleSubmit} style={styles.submit}>
        <Text style={styles.submitText}>Mulai panggilan</Text>
      </Button>
    </BottomSheetModal>
  );
}
