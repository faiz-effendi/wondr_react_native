import { Text, View } from "react-native";
import { ActionTile, Card, InfoRow, InlineAlert, PillButton, ResultView, ScreenFooter, ScreenTemplate, StatusCard, WondrIcon } from "@/shared/components";
import useElapsedSeconds from "@/shared/hooks/useElapsedSeconds";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import { colors } from "@/shared/theme/colors";
import { formatDuration } from "@/shared/utils/format";
import { callReasonLabel } from "../../callReasons";
import { useCall } from "../../CallContext";
import CallIllustration from "../../components/CallIllustration";
import ConsentDialog from "../../components/ConsentDialog";
import TicketNumberCard from "../../components/TicketNumberCard";
import type { MediaState } from "../../types";
import { createStyles } from "./styles";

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
  const elapsed = useElapsedSeconds(answeredLocalAt, endedLocalAt, !finished);
  const duration = formatDuration(elapsed);
  const reason = call?.callReason ?? state.reason;
  const reasonLabel = reason ? callReasonLabel(reason) : "Customer Service";

  if (finished) {
    const dropped = call?.status === "FAILED";
    return (
      <ScreenTemplate
        title="Wondr call"
        contentContainerStyle={styles.endedContent}
        footer={
          <ScreenFooter>
            <PillButton label={exitLabel} onPress={onExit} />
          </ScreenFooter>
        }
      >
        <ResultView
          announceBody={false}
          illustration={<CallIllustration variant={dropped ? "failed" : "default"} />}
          title={dropped ? "Panggilan terputus" : "Panggilan selesai"}
          body={
            dropped
              ? `Koneksi ke CS terputus. Kamu bisa menelepon lagi dari ${returnPlace}.`
              : "Terima kasih sudah menghubungi Customer Service BNI."
          }
          illustrationStyle={styles.endedIllustration}
          titleStyle={styles.endedTitle}
          bodyStyle={styles.endedBody}
        >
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
          <Card style={styles.endedInfo}>
            <InfoRow label="Durasi" value={duration} />
            <InfoRow label="Keperluan" value={reasonLabel} />
            {cardBlocked ? (
              <InfoRow label="Status kartu" value="Diblokir" tone="danger" />
            ) : null}
          </Card>
          {state.errorMessage ? (
            <InlineAlert announce={false} message={state.errorMessage} textStyle={styles.endedError} />
          ) : null}
        </ResultView>
      </ScreenTemplate>
    );
  }

  const agentDisconnected =
    !!agentConnection &&
    (agentConnection.signaling === "DISCONNECTED" ||
      agentConnection.media === "DISCONNECTED");
  const muteDisabled = mediaState === "connecting";

  return (
    <ScreenTemplate
      title="Telepon CS"
      contentContainerStyle={styles.content}
      footer={
        <ScreenFooter gap={21}>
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
        </ScreenFooter>
      }
      overlay={
        <ConsentDialog
          visible={!!consentPrompt}
          text={consentPrompt?.textBody ?? ""}
          onAccept={() => void answerConsent("GIVEN")}
          onDecline={() => void answerConsent("DECLINED")}
        />
      }
    >
      <StatusCard label={mediaLabel(mediaState)} value={duration} />
      {agentDisconnected ? (
        <Text accessibilityRole="alert" style={styles.note}>
          Koneksi CS terputus, menunggu tersambung kembali…
        </Text>
      ) : null}
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        Info panggilan
      </Text>
      <Card style={styles.info}>
        <InfoRow label="Agen" value="Customer Service BNI" />
        <InfoRow label="Keperluan" value={reasonLabel} />
        <InfoRow label="Biaya" value="Gratis" tone="success" />
        {cardBlocked ? (
          <InfoRow label="Status kartu" value="Diblokir" tone="danger" />
        ) : null}
      </Card>
    </ScreenTemplate>
  );
}
