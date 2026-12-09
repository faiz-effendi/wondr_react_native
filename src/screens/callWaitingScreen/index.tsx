import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/shared/components/Button';
import { useCall } from '../../context/CallContext';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import type { CallState } from '../../services/call/types';
import { globalStyles } from '@/shared/theme/globalStyles';
import { createStyles } from './styles';

interface WaitingCopy {
  title: string;
  subtitle: string | null;
  finished: boolean;
}

function describe(state: CallState): WaitingCopy {
  const { phase, call, queuePosition, errorMessage } = state;

  if (phase === 'ended') {
    if (!call) return { title: 'Panggilan gagal dimulai', subtitle: errorMessage, finished: true };
    if (call.status === 'MISSED') return { title: 'CS sedang sibuk', subtitle: 'Belum ada CS yang tersedia. Silakan coba lagi nanti.', finished: true };
    if (call.status === 'CANCELLED') return { title: 'Panggilan dibatalkan', subtitle: null, finished: true };
    if (call.status === 'ENDED') return { title: 'Panggilan berakhir', subtitle: null, finished: true };
    return { title: 'Panggilan gagal', subtitle: 'Koneksi terputus. Silakan coba lagi.', finished: true };
  }
  if (phase === 'starting' || !call) return { title: 'Menunggu…', subtitle: 'Memulai panggilan…', finished: false };
  if (call.status === 'RINGING') return { title: 'Menunggu…', subtitle: 'Menghubungkan ke Customer Service…', finished: false };
  if (queuePosition !== null) return { title: 'Menunggu…', subtitle: `Posisi antrian ke-${queuePosition}`, finished: false };
  return { title: 'Menunggu…', subtitle: 'Kamu sedang dalam antrian', finished: false };
}

interface CallWaitingScreenProps {
  onExit: () => void;
}

/** Deliberately minimal placeholder: white screen with waiting text until an agent answers. */
export default function CallWaitingScreen({ onExit }: CallWaitingScreenProps) {
  const { styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { state, cancel, reset } = useCall();
  const { title, subtitle, finished } = describe(state);
  // While waiting, errorMessage carries transient issues (e.g. a failed cancel request).
  const transientError = !finished ? state.errorMessage : null;

  function handleBack() {
    reset();
    onExit();
  }

  return (
    <View style={[globalStyles.screen, styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {!!transientError && <Text accessibilityRole="alert" style={styles.error}>{transientError}</Text>}

        {finished ? (
          <Button label="Kembali" onPress={handleBack} style={styles.back}>
            <Text style={styles.backText}>Kembali</Text>
          </Button>
        ) : (
          <Button label="Batalkan panggilan" onPress={state.ending ? undefined : () => void cancel()} style={[styles.cancel, state.ending && styles.disabled]}>
            <Text style={styles.cancelText}>{state.ending ? 'Membatalkan…' : 'Batalkan'}</Text>
          </Button>
        )}
      </View>
    </View>
  );
}
