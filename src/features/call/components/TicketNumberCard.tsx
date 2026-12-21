import { useEffect } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WondrIcon } from "@/shared/components";
import useCopyToClipboard from "@/shared/hooks/useCopyToClipboard";
import type { CopyState } from "@/shared/hooks/useCopyToClipboard";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import { colors } from "@/shared/theme/colors";
import { font } from "@/shared/theme/fonts";
import { pressedFeedback } from "@/shared/theme/interaction";

const createStyles = (u: number) =>
  StyleSheet.create({
    card: {
      padding: 16 * u,
      gap: 12 * u,
      borderRadius: 20 * u,
      borderWidth: 1.5,
      borderColor: colors.successBorder,
      backgroundColor: colors.successSurface,
    },
    header: { flexDirection: "row", alignItems: "center", gap: 10 * u },
    iconTile: {
      width: 40 * u,
      height: 40 * u,
      borderRadius: 14 * u,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.successTint,
    },
    label: {
      flex: 1,
      fontFamily: font.demi,
      fontSize: 15 * u,
      lineHeight: 20 * u,
      color: colors.successDark,
    },
    badge: {
      paddingHorizontal: 10 * u,
      paddingVertical: 4 * u,
      borderRadius: 12 * u,
      backgroundColor: colors.successDark,
    },
    badgeText: {
      fontFamily: font.bold,
      fontSize: 12 * u,
      lineHeight: 16 * u,
      color: colors.white,
    },
    number: {
      fontFamily: font.bold,
      fontSize: 24 * u,
      lineHeight: 32 * u,
      letterSpacing: 0.5 * u,
      color: colors.ink,
      fontVariant: ["tabular-nums"],
    },
    button: {
      minHeight: 44 * u,
      borderRadius: 22 * u,
      paddingHorizontal: 16 * u,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8 * u,
      backgroundColor: colors.successDark,
    },
    buttonFailed: {
      backgroundColor: colors.white,
      borderWidth: 1.5,
      borderColor: colors.dangerText,
    },
    buttonLabel: {
      fontFamily: font.demi,
      fontSize: 15 * u,
      lineHeight: 20 * u,
    },
  });

const buttonLabels: Record<CopyState, string> = {
  idle: "Salin nomor laporan",
  copied: "Nomor laporan tersalin",
  failed: "Gagal menyalin, coba lagi",
};

interface TicketNumberCardProps {
  ticketNumber: string;
  style?: StyleProp<ViewStyle>;
}

/** Green highlight card with the report number from `ticket_created` and a one-tap copy button (call-ended screen). */
export default function TicketNumberCard({
  ticketNumber,
  style,
}: TicketNumberCardProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const { state: copyState, copy, reset } = useCopyToClipboard({
    copiedMessage: "Nomor laporan disalin",
    failedMessage: "Nomor laporan gagal disalin",
  });

  useEffect(() => {
    reset();
  }, [ticketNumber, reset]);

  const failed = copyState === "failed";
  const ink = failed ? colors.dangerText : colors.white;

  return (
    <View accessibilityLiveRegion="polite" style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={styles.iconTile}>
          <WondrIcon
            name="ticket-confirmation-outline"
            size={22 * unit}
            color={colors.successDark}
          />
        </View>
        <Text style={styles.label}>Nomor laporan</Text>
      </View>
      <Text
        selectable
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.number}
      >
        {ticketNumber}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Salin nomor laporan ${ticketNumber}`}
        hitSlop={8 * unit}
        onPress={() => void copy(ticketNumber)}
        style={({ pressed }) => [
          styles.button,
          failed && styles.buttonFailed,
          pressed && pressedFeedback,
        ]}
      >
        <WondrIcon
          name={copyState === "copied" ? "check" : "content-copy"}
          size={20 * unit}
          color={ink}
        />
        <Text style={[styles.buttonLabel, { color: ink }]}>
          {buttonLabels[copyState]}
        </Text>
      </Pressable>
    </View>
  );
}
