import { StyleSheet } from "react-native";
import { colors } from "@/shared/theme/colors";
import { font } from "@/shared/theme/fonts";

export const createStyles = (u: number) =>
  StyleSheet.create({
    content: {
      flexGrow: 1,
      alignItems: "center",
      paddingHorizontal: 24 * u,
      paddingBottom: 16 * u,
    },
    // Illustration is 240x200 (FigCraft: 200x167); top margins trimmed so the title moves down only ~15.
    illustrationWaiting: { marginTop: 28 * u },
    illustrationFailed: { marginTop: 44 * u },
    title: {
      fontFamily: font.bold,
      fontSize: 24 * u,
      lineHeight: 32 * u,
      color: colors.ink,
      textAlign: "center",
    },
    titleWaiting: { marginTop: 26 * u },
    titleFailed: { marginTop: 9 * u },
    body: {
      fontFamily: font.regular,
      fontSize: 16 * u,
      lineHeight: 22 * u,
      color: colors.ink,
      textAlign: "center",
      marginTop: 8 * u,
      paddingHorizontal: 8 * u,
    },
    error: {
      fontFamily: font.regular,
      fontSize: 13 * u,
      lineHeight: 19 * u,
      color: colors.dangerText,
      textAlign: "center",
      marginTop: 10 * u,
      paddingHorizontal: 8 * u,
    },
    info: { alignSelf: "stretch", marginTop: 42 * u, padding: 16 * u, gap: 12 * u },
    footer: {
      paddingHorizontal: 24 * u,
      paddingTop: 12 * u,
      gap: 8 * u,
      backgroundColor: colors.white,
    },
  });

export type Styles = ReturnType<typeof createStyles>;
