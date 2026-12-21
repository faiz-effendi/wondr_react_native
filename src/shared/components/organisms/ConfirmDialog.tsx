import { Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PillButton from "../atoms/PillButton";
import type { PillButtonVariant } from "../atoms/PillButton";
import useScreenStyles from "../../hooks/useScreenStyles";
import { colors } from "../../theme/colors";
import { font } from "../../theme/fonts";

// Same card as the recording-consent dialog (FigCraft R03), used here for 03h "Konfirmasi log out".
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
  });

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmVariant?: PillButtonVariant;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Also runs for the Android back button. */
  onCancel: () => void;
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
}: ConfirmDialogProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.scrim}>
        <View
          accessibilityViewIsModal
          style={[styles.card, { marginBottom: insets.bottom + 16 * unit }]}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.body}>{message}</Text>
          <View style={styles.actions}>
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
