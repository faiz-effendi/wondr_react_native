import { StyleSheet } from "react-native";
import { colors } from "@/shared/theme/colors";
import { font } from "@/shared/theme/fonts";

export const createStyles = (u: number) =>
  StyleSheet.create({
    content: { flexGrow: 1, backgroundColor: colors.white },
    search: { marginTop: 24 * u },
    body: { paddingTop: 32 * u },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 24 * u,
    },
    sectionTitle: {
      fontFamily: font.bold,
      fontSize: 20 * u,
      color: colors.ink,
    },
    seeAll: {
      fontFamily: font.demi,
      fontSize: 14 * u,
      color: colors.orange,
      textDecorationLine: "underline",
    },
    shortcuts: { paddingHorizontal: 24 * u, paddingTop: 20 * u, gap: 16 * u },
    shortcut: { width: 96 * u, alignItems: "center", gap: 0 },
    shortcutLabel: {
      fontFamily: font.demi,
      fontSize: 12 * u,
      lineHeight: 16 * u,
      color: colors.ink,
      textAlign: "center",
      marginTop: 10 * u,
    },
    helpTitle: { marginTop: 36 * u, paddingHorizontal: 24 * u },
    reportTitle: { marginTop: 24 * u, paddingHorizontal: 24 * u },
    options: {
      marginHorizontal: 24 * u,
      marginTop: 16 * u,
      borderWidth: 1,
      borderColor: colors.divider,
      borderRadius: 22 * u,
      paddingHorizontal: 16 * u,
      backgroundColor: colors.white,
    },
    reportOption: { minHeight: 74 * u, paddingVertical: 13 * u },
    error: {
      fontFamily: font.regular,
      color: colors.dangerText,
      fontSize: 12 * u,
      lineHeight: 18 * u,
      marginTop: 12 * u,
      marginHorizontal: 24 * u,
    },
  });

export type Styles = ReturnType<typeof createStyles>;
