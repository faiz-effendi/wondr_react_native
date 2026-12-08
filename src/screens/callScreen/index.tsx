import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheetModal from '../../components/common/BottomSheetModal';
import Button from '../../components/common/Button';
import Brand from '../../components/presentation/Brand';
import WondrIcon from '../../components/presentation/WondrIcon';
import { callReasonLabel } from '../../constants/CallReasons';
import { colors } from '../../constants/Colors';
import { useCall } from '../../context/CallContext';
import useScreenStyles from '../../hooks/useScreenStyles';
import type { VerificationStatus } from '../../services/api/types';
import type { CallState } from '../../services/call/types';
import { globalStyles } from '../../styles/GlobalStyle';
import type { Styles } from './styles';
import { createStyles } from './styles';

const verificationLabels: Record<VerificationStatus, string> = {
  UNVERIFIED: 'Belum terverifikasi',
  VERIFIED: 'Identitas terverifikasi',
  FAILED: 'Verifikasi gagal',
  LOGGED_IN: 'Nasabah wondr',
};

function formatDuration(totalSeconds: number): string {
  return [Math.floor(totalSeconds / 60), totalSeconds % 60].map(value => String(value).padStart(2, '0')).join(':');
}

function endedReason(state: CallState): string {
  if (state.endedByMe) return 'Kamu mengakhiri panggilan';
  if (state.call?.status === 'FAILED') return 'Koneksi terputus';
  return 'Panggilan diakhiri oleh CS';
}

interface CallScreenProps {
  onExit: () => void;
}

export default function CallScreen({ onExit }: CallScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { state, hangUp, setMuted, toggleSpeaker, answerConsent } = useCall();
  const { call, mediaState, muted, speakerOn, ending, answeredLocalAt, endedLocalAt, agentConnection, cardBlocked, ticket, consentPrompt } = state;
  const finished = state.phase !== 'active';
  const [now, setNow] = useState(Date.now);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (finished) {
      pulse.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse, finished]);

  useEffect(() => {
    if (finished) return undefined;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active') tick();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [finished]);

  const elapsed = answeredLocalAt === null ? 0 : Math.max(0, Math.floor(((endedLocalAt ?? now) - answeredLocalAt) / 1000));
  const duration = formatDuration(elapsed);
  const agentDisconnected = !finished && !!agentConnection && (agentConnection.signaling === 'DISCONNECTED' || agentConnection.media === 'DISCONNECTED');
  const muteDisabled = finished || mediaState === 'connecting';

  let pillText = duration;
  let dotStyle: Styles['dotPending'] | null = null;
  if (!finished && mediaState !== 'connected') {
    dotStyle = mediaState === 'failed' ? styles.dotFailed : styles.dotPending;
    pillText = mediaState === 'reconnecting' ? 'Menyambungkan ulang…' : mediaState === 'failed' ? 'Audio bermasalah' : 'Menghubungkan audio…';
  }

  const verification = call?.verificationStatus;
  const chipStyle = verification === 'VERIFIED' ? styles.chipVerified : verification === 'FAILED' ? styles.chipFailed : null;

  return (
    <View style={[globalStyles.screen, styles.screen]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 28 * unit, paddingBottom: insets.bottom + 24 * unit }]}>
        <Brand width={115 * unit} />
        <View style={styles.identity}>
          <View style={styles.rings}>
            <Animated.View pointerEvents="none" style={[styles.outerRing, {
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0.2] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) }],
            }]} />
            <Animated.View pointerEvents="none" style={[styles.innerRing, {
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }],
            }]} />
            <View style={styles.avatar}><WondrIcon name="headset" size={64 * unit} /></View>
          </View>
          <Text style={styles.title}>Customer Service BNI</Text>
          <Text style={styles.subtitle}>{call ? callReasonLabel(call.callReason) : 'Telepon bebas pulsa'}</Text>
          {!!verification && (
            <View style={[styles.chip, chipStyle]}>
              <Text style={[styles.chipText, verification === 'FAILED' && styles.chipTextLight]}>{verificationLabels[verification]}</Text>
            </View>
          )}
          <View style={styles.durationPill}>
            <View style={[styles.dot, dotStyle]} />
            <Text style={styles.duration}>{pillText}</Text>
          </View>
          {agentDisconnected && <Text accessibilityRole="alert" style={styles.agentNote}>Koneksi CS terputus, menunggu tersambung kembali…</Text>}
          {!!cardBlocked && (
            <View style={styles.banner}>
              <WondrIcon name="credit-card-lock-outline" size={22 * unit} />
              <Text style={styles.bannerText}>Kartu {cardBlocked.maskedNumber} berhasil diblokir · Ref {cardBlocked.blockRef}</Text>
            </View>
          )}
        </View>

        {finished ? (
          <View style={styles.ended}>
            <Text accessibilityRole="header" style={styles.endedTitle}>Panggilan berakhir</Text>
            <Text style={styles.endedReason}>{endedReason(state)} · {duration}</Text>
            {!!ticket && (
              <View style={styles.ticket}>
                <Text style={styles.ticketText}>Tiket {ticket.ticketNumber}: {ticket.subject}</Text>
              </View>
            )}
            {!!state.errorMessage && <Text style={styles.endedError}>{state.errorMessage}</Text>}
            <Button label="Kembali" onPress={onExit} style={styles.backButton}>
              <Text style={styles.backText}>Kembali</Text>
            </Button>
          </View>
        ) : (
          <View style={styles.controls}>
            <View style={styles.toggleRow}>
              <View style={styles.control}>
                <Pressable accessibilityRole="button" accessibilityLabel="Speaker" accessibilityState={{ selected: speakerOn }} onPress={toggleSpeaker} style={({ pressed }) => [styles.controlButton, speakerOn && styles.activeButton, pressed && styles.pressed]}>
                  <WondrIcon name={speakerOn ? 'volume-high' : 'volume-medium'} size={28 * unit} />
                </Pressable>
                <Text style={styles.controlLabel}>Speaker {speakerOn ? 'aktif' : 'nonaktif'}</Text>
              </View>
              <View style={styles.control}>
                <Pressable accessibilityRole="button" accessibilityLabel="Mute" accessibilityState={{ selected: muted, disabled: muteDisabled }} disabled={muteDisabled} onPress={() => setMuted(!muted)} style={({ pressed }) => [styles.controlButton, muted && styles.activeButton, muteDisabled && styles.disabled, pressed && styles.pressed]}>
                  <WondrIcon name={muted ? 'microphone-off' : 'microphone-outline'} size={28 * unit} />
                </Pressable>
                <Text style={styles.controlLabel}>{muted ? 'Aktifkan mikrofon' : 'Nonaktifkan mikrofon'}</Text>
              </View>
            </View>
            <Button label="Tutup panggilan" onPress={ending ? undefined : () => void hangUp()} style={[styles.endButton, ending && styles.disabled]}>
              <WondrIcon name="phone-hangup" size={32 * unit} color={colors.white} />
            </Button>
            <Text style={styles.endLabel}>{ending ? 'Mengakhiri…' : 'Tutup panggilan'}</Text>
          </View>
        )}
      </ScrollView>

      <BottomSheetModal visible={!finished && !!consentPrompt} onClose={() => {}} dismissable={false}>
        <Text style={styles.sheetTitle}>Persetujuan rekaman</Text>
        <Text style={styles.sheetText}>{consentPrompt?.textBody ?? ''}</Text>
        <View style={styles.sheetActions}>
          <Button label="Tolak" onPress={() => void answerConsent('DECLINED')} style={[styles.sheetAction, styles.sheetSecondary]}>
            <Text style={styles.sheetActionText}>Tolak</Text>
          </Button>
          <Button label="Setuju" onPress={() => void answerConsent('GIVEN')} style={[styles.sheetAction, styles.sheetPrimary]}>
            <Text style={styles.sheetActionText}>Setuju</Text>
          </Button>
        </View>
      </BottomSheetModal>
    </View>
  );
}
