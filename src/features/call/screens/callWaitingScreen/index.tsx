import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Card, InfoRow, InlineAlert, PillButton, ResultView, ScreenFooter, ScreenTemplate } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import type { CallReason } from '../../api/types';
import { callReasonLabel } from '../../callReasons';
import { useCall } from '../../CallContext';
import CallIllustration from '../../components/CallIllustration';
import type { CallIllustrationVariant } from '../../components/CallIllustration';
import type { CallState } from '../../types';
import { createStyles } from './styles';

type WaitingView =
  | { kind: 'waiting' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; illustration: CallIllustrationVariant; title: string; body: string };

function describe(state: CallState): WaitingView {
  const { phase, call, errorMessage } = state;
  if (phase === 'idle') return { kind: 'cancelled' };
  if (phase !== 'ended') return { kind: 'waiting' };
  if (!call) return { kind: 'failed', illustration: 'failed', title: 'Panggilan gagal dimulai', body: errorMessage ?? 'Terjadi kesalahan. Coba lagi.' };

  switch (call.status) {
    case 'CANCELLED':
      return { kind: 'cancelled' };
    case 'MISSED':
      return { kind: 'failed', illustration: 'busy', title: 'CS sedang sibuk', body: 'Semua CS sedang melayani nasabah lain. Coba telepon lagi beberapa menit lagi, ya.' };
    case 'ENDED':
      return { kind: 'failed', illustration: 'busy', title: 'Panggilan berakhir', body: 'Panggilan berakhir sebelum tersambung ke CS. Coba telepon lagi, ya.' };
    default:
      return { kind: 'failed', illustration: 'failed', title: 'Panggilan gagal', body: errorMessage ?? 'Koneksi terputus. Periksa jaringanmu lalu coba lagi.' };
  }
}

interface CallWaitingScreenProps {
  onExit: () => void;
  onRetry?: (reason: CallReason) => void;
  exitLabel?: string;
}

/** Waiting for an agent (FigCraft R04) and the outcomes before one answers: busy (R10) and failed (R11). */
export default function CallWaitingScreen({ onExit, onRetry, exitLabel = 'Kembali' }: CallWaitingScreenProps) {
  const { styles } = useScreenStyles(createStyles);
  const { state, cancel } = useCall();
  const view = describe(state);
  const reason = state.call?.callReason ?? state.reason;

  useEffect(() => {
    if (view.kind === 'cancelled') onExit();
  }, [view.kind, onExit]);

  if (view.kind === 'cancelled') return null;

  if (view.kind === 'failed') {
    return (
      <ScreenTemplate
        title="Telepon CS"
        contentContainerStyle={styles.content}
        footer={
          <ScreenFooter gap={8}>
            {reason && onRetry ? <PillButton label="Coba Lagi" onPress={() => onRetry(reason)} /> : null}
            <PillButton label={exitLabel} variant="secondary" onPress={onExit} />
          </ScreenFooter>
        }
      >
        <ResultView illustration={<CallIllustration variant={view.illustration} />} title={view.title} body={view.body} />
      </ScreenTemplate>
    );
  }

  // While waiting, errorMessage carries transient issues (e.g. a failed cancel request).
  const transientError = state.errorMessage;

  return (
    <ScreenTemplate
      title="Wondr call"
      contentContainerStyle={styles.content}
      footer={
        <ScreenFooter gap={8}>
          <PillButton
            label={state.ending ? 'Membatalkan…' : 'Batalkan Panggilan'}
            variant="secondary"
            disabled={state.ending}
            onPress={() => void cancel()}
          />
        </ScreenFooter>
      }
    >
      <View style={styles.illustrationWaiting}><CallIllustration variant="queue" /></View>
      <Text accessibilityRole="header" style={[styles.title, styles.titleWaiting]}>Menghubungkan ke CS…</Text>
      <Text style={styles.body}>Sebentar ya, kami sedang mencarikan CS terbaik untukmu.</Text>
      {transientError ? <InlineAlert message={transientError} textStyle={styles.error} /> : null}
      <Card style={styles.info}>
        {reason ? <InfoRow label="Keperluan" value={callReasonLabel(reason)} /> : null}
        <InfoRow label="Biaya" value="Gratis" tone="success" />
        {state.queuePosition !== null ? <InfoRow label="Antrian ke" value={String(state.queuePosition)} /> : null}
      </Card>
    </ScreenTemplate>
  );
}
