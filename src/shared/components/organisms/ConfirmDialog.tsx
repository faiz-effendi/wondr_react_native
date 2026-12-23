import { Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PillButton from "../atoms/PillButton";
import type { PillButtonVariant } from "../atoms/PillButton";
import useScreenStyles from "../../hooks/useScreenStyles";
import { colors } from "../../theme/colors";
import { font } from "../../theme/fonts";

// Bottom confirmation card (FigCraft 03h). density="compact" is the recording-consent card (FigCraft R03).
const createStyles = (u: number) =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: colors.scrim,
      paddingHorizontal: 13 * u,
    },
    card: {
      width: "100%",
      maxWidth: 454,
      alignSelf: "center",
      backgroundColor: colors.white,
      borderRadius: 24 * u,
      paddingTop: 24 * u,
      paddingHorizontal: 16 * u,
      paddingBottom: 16 * u,
    },
    title: {
      fontFamily: font.bold,
      fontSize: 22 * u,
      lineHeight: 28 * u,
      color: colors.ink,
    },
    body: {
      fontFamily: font.regular,
      fontSize: 16 * u,
      lineHeight: 22 * u,
      color: colors.ink,
      marginTop: 8 * u,
    },
    actions: { marginTop: 24 * u, gap: 8 * u },
    cardCompact: { paddingTop: 16 * u },
    bodyCompact: { fontSize: 12 * u, lineHeight: 16 * u },
    actionsCompact: { marginTop: 16 * u },
  });

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  /** Leave out when the title says enough. */
  message?: string;
  confirmLabel: string;
  confirmVariant?: PillButtonVariant;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Also runs for the Android back button. */
  onCancel: () => void;
  /** 'compact' is the recording-consent card: 16 padding all round, 12/16 body, 16 above the buttons. */
  density?: "regular" | "compact";
  /** Android back. Defaults to onCancel. */
  onRequestClose?: () => void;
}

/** Bottom card on a dimmed screen asking the user to confirm an action. */
export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  confirmVariant = "primary",
  cancelLabel = "Batal",
  onConfirm,
  onCancel,
  density = "regular",
  onRequestClose,
}: ConfirmDialogProps) {
  const compact = density === "compact";
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose ?? onCancel}
    >
      <View style={styles.scrim}>
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            compact && styles.cardCompact,
            { marginBottom: insets.bottom + 16 * unit },
          ]}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {message ? (
            <Text style={[styles.body, compact && styles.bodyCompact]}>
              {message}
            </Text>
          ) : null}
          <View style={[styles.actions, compact && styles.actionsCompact]}>
            <PillButton
              label={confirmLabel}
              variant={confirmVariant}
              onPress={onConfirm}
            />
            <PillButton
              label={cancelLabel}
              variant="secondary"
              onPress={onCancel}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
