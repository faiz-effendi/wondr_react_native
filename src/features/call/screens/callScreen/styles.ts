import { StyleSheet } from "react-native";
import { colors } from "@/shared/theme/colors";
import { font } from "@/shared/theme/fonts";

export const createStyles = (u: number) =>
  StyleSheet.create({
    // FigCraft R05: status card at y 194 (header ends at y 88), "Info panggilan" at y 320, controls + button docked at the bottom.
    content: {
      flexGrow: 1,
      paddingHorizontal: 24 * u,
      paddingTop: 106 * u,
      paddingBottom: 16 * u,
    },
    note: {
      fontFamily: font.regular,
      fontSize: 12 * u,
      lineHeight: 17 * u,
      color: colors.dangerText,
      marginTop: 10 * u,
    },
    sectionTitle: {
      fontFamily: font.bold,
      fontSize: 20 * u,
      lineHeight: 25 * u,
      color: colors.ink,
      marginTop: 26 * u,
    },
    info: { marginTop: 12 * u, padding: 16 * u, gap: 12 * u },
    footer: {
      paddingHorizontal: 24 * u,
      paddingTop: 12 * u,
      gap: 21 * u,
      backgroundColor: colors.white,
    },
    controls: { flexDirection: "row", justifyContent: "center", gap: 40 * u },
    // FigCraft R07
    endedContent: {
      flexGrow: 1,
      alignItems: "center",
      paddingHorizontal: 24 * u,
      paddingTop: 20 * u,
      paddingBottom: 16 * u,
    },
    endedIllustration: { marginTop: 0 },
    endedTitle: {
      fontFamily: font.bold,
      fontSize: 24 * u,
      lineHeight: 32 * u,
      color: colors.ink,
      textAlign: "center",
      marginTop: 8 * u,
    },
    endedBody: {
      fontFamily: font.regular,
      fontSize: 14 * u,
      lineHeight: 22 * u,
      color: colors.ink,
      textAlign: "center",
      marginTop: 2 * u,
      paddingHorizontal: 8 * u,
    },
    endedTicket: { alignSelf: "stretch", marginTop: 24 * u },
    endedTicketNote: {
      alignSelf: "stretch",
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6 * u,
      marginTop: 8 * u,
      paddingHorizontal: 4 * u,
    },
    endedTicketNoteText: {
      flex: 1,
      fontFamily: font.regular,
      fontSize: 13 * u,
      lineHeight: 18 * u,
      color: colors.textSecondary,
    },
    endedTicketNoteStrong: { fontFamily: font.bold, color: colors.successDark },
    endedInfo: { alignSelf: "stretch", marginTop: 24 * u, padding: 16 * u, gap: 12 * u },
    endedError: {
      fontFamily: font.regular,
      fontSize: 12 * u,
      lineHeight: 17 * u,
      color: colors.dangerText,
      textAlign: "center",
      marginTop: 12 * u,
    },
    endedFooter: {
      paddingHorizontal: 24 * u,
      paddingTop: 12 * u,
      backgroundColor: colors.white,
    },
  });

export type Styles = ReturnType<typeof createStyles>;
