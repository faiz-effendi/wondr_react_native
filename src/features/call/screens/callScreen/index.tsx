import { useEffect, useState } from "react";
import { AppState, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ActionTile from "@/shared/components/ActionTile";
import PillButton from "@/shared/components/PillButton";
import ScreenHeader from "@/shared/components/ScreenHeader";
import StatusCard from "@/shared/components/StatusCard";
import WondrIcon from "@/shared/components/WondrIcon";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import { colors } from "@/shared/theme/colors";
import { globalStyles } from "@/shared/theme/globalStyles";
import { callReasonLabel } from "../../callReasons";
import { useCall } from "../../CallContext";
import CallIllustration from "../../components/CallIllustration";
import ConsentDialog from "../../components/ConsentDialog";
import { InfoCard, InfoRow } from "../../components/InfoCard";
import TicketNumberCard from "../../components/TicketNumberCard";
import type { MediaState } from "../../types";
import { createStyles } from "./styles";

function formatDuration(totalSeconds: number): string {
  return [Math.floor(totalSeconds / 60), totalSeconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function mediaLabel(mediaState: MediaState): string {
  if (mediaState === "reconnecting") return "Menyambungkan ulang…";
  if (mediaState === "failed") return "Audio bermasalah";
  if (mediaState === "connected") return "Panggilan terhubung";
  return "Menghubungkan audio…";
}

interface CallScreenProps {
  onExit: () => void;
  returnPlace: "Beranda" | "Bantuan";
  exitLabel: string;
}

/** Live call (FigCraft R05/R06), then the summary (R07/R08). The consent dialog here is only the fallback when the pre-queue answer cannot be sent. */
export default function CallScreen({ onExit, returnPlace, exitLabel }: CallScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { state, hangUp, setMuted, toggleSpeaker, answerConsent } = useCall();
  const {
    call,
    mediaState,
    muted,
    speakerOn,
    ending,
    answeredLocalAt,
    endedLocalAt,
    agentConnection,
    cardBlocked,
    ticket,
    consentPrompt,
  } = state;
  const finished = state.phase !== "active";
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (finished) return undefined;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 1000);
    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState === "active") tick();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [finished]);

  const elapsed =
    answeredLocalAt === null
      ? 0
      : Math.max(
          0,
          Math.floor(((endedLocalAt ?? now) - answeredLocalAt) / 1000),
        );
  const duration = formatDuration(elapsed);
  const reason = call?.callReason ?? state.reason;
  const reasonLabel = reason ? callReasonLabel(reason) : "Customer Service";

  if (finished) {
    const dropped = call?.status === "FAILED";
    return (
      <View
        style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}
      >
        <ScreenHeader title="Wondr call" />
        <ScrollView contentContainerStyle={styles.endedContent}>
          <CallIllustration variant={dropped ? "failed" : "default"} />
          <Text accessibilityRole="header" style={styles.endedTitle}>
            {dropped ? "Panggilan terputus" : "Panggilan selesai"}
          </Text>
          <Text style={styles.endedBody}>
            {dropped
              ? `Koneksi ke CS terputus. Kamu bisa menelepon lagi dari ${returnPlace}.`
              : "Terima kasih sudah menghubungi Customer Service BNI."}
          </Text>
          {ticket ? (
            <>
              <TicketNumberCard
                ticketNumber={ticket.ticketNumber}
                style={styles.endedTicket}
              />
              <View style={styles.endedTicketNote}>
                <WondrIcon
                  name="alert-circle-outline"
                  size={16 * unit}
                  color={colors.successDark}
                />
                <Text style={styles.endedTicketNoteText}>
                  <Text style={styles.endedTicketNoteStrong}>Penting:</Text>{" "}
                  Kamu butuh nomor ini untuk cek status laporan.
                </Text>
              </View>
            </>
          ) : null}
          <InfoCard style={styles.endedInfo}>
            <InfoRow label="Durasi" value={duration} />
            <InfoRow label="Keperluan" value={reasonLabel} />
            {cardBlocked ? (
              <InfoRow label="Status kartu" value="Diblokir" tone="danger" />
            ) : null}
          </InfoCard>
          {state.errorMessage ? (
            <Text style={styles.endedError}>{state.errorMessage}</Text>
          ) : null}
        </ScrollView>
        <View
          style={[
            styles.endedFooter,
            { paddingBottom: insets.bottom + 16 * unit },
          ]}
        >
          <PillButton label={exitLabel} onPress={onExit} />
        </View>
      </View>
    );
  }

  const agentDisconnected =
    !!agentConnection &&
    (agentConnection.signaling === "DISCONNECTED" ||
      agentConnection.media === "DISCONNECTED");
  const muteDisabled = mediaState === "connecting";

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title="Telepon CS" />
      <ScrollView contentContainerStyle={styles.content}>
        <StatusCard label={mediaLabel(mediaState)} value={duration} />
        {agentDisconnected ? (
          <Text accessibilityRole="alert" style={styles.note}>
            Koneksi CS terputus, menunggu tersambung kembali…
          </Text>
        ) : null}
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Info panggilan
        </Text>
        <InfoCard style={styles.info}>
          <InfoRow label="Agen" value="Customer Service BNI" />
          <InfoRow label="Keperluan" value={reasonLabel} />
          <InfoRow label="Biaya" value="Gratis" tone="success" />
          {cardBlocked ? (
            <InfoRow label="Status kartu" value="Diblokir" tone="danger" />
          ) : null}
        </InfoCard>
      </ScrollView>
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + 16 * unit }]}
      >
        <View style={styles.controls}>
          <ActionTile
            icon={speakerOn ? "volume-high" : "volume-medium"}
            label={speakerOn ? "Speaker aktif" : "Speaker"}
            accessibilityLabel="Speaker"
            active={speakerOn}
            onPress={toggleSpeaker}
          />
          <ActionTile
            icon={muted ? "microphone-off" : "microphone-outline"}
            label={muted ? "Mikrofon mati" : "Bisukan"}
            accessibilityLabel="Bisukan mikrofon"
            active={muted}
            disabled={muteDisabled}
            onPress={() => setMuted(!muted)}
          />
        </View>
        <PillButton
          label={ending ? "Mengakhiri…" : "Akhiri Panggilan"}
          variant="danger"
          icon="phone-hangup"
          disabled={ending}
          onPress={() => void hangUp()}
        />
      </View>

      <ConsentDialog
        visible={!!consentPrompt}
        text={consentPrompt?.textBody ?? ""}
        onAccept={() => void answerConsent("GIVEN")}
        onDecline={() => void answerConsent("DECLINED")}
      />
    </View>
  );
}
