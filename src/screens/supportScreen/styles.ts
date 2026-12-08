import { StyleSheet } from "react-native";
import { colors } from "../../constants/Colors";
import { font } from "../../constants/Fonts";

export const createStyles = (u: number) =>
  StyleSheet.create({
    content: { flexGrow: 1, backgroundColor: colors.white },
    header: {
      backgroundColor: colors.grey,
      paddingHorizontal: 24 * u,
      paddingBottom: 24 * u,
    },
    back: {
      width: 48 * u,
      height: 28 * u,
      justifyContent: "center",
      marginLeft: -6 * u,
    },
    title: {
      fontFamily: font.bold,
      fontSize: 26 * u,
      lineHeight: 36 * u,
      color: colors.ink,
      marginTop: 24 * u,
    },
    search: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12 * u,
      marginTop: 24 * u,
      minHeight: 54 * u,
      paddingHorizontal: 16 * u,
      borderRadius: 14 * u,
      borderWidth: 1.5 * u,
      borderColor: colors.ink,
      backgroundColor: colors.white,
    },
    searchInput: {
      flex: 1,
      fontFamily: font.regular,
      fontSize: 15 * u,
      color: colors.ink,
      paddingVertical: 12 * u,
    },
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
    shortcut: { width: 96 * u, alignItems: "center" },
    shortcutIcon: {
      width: 56 * u,
      height: 56 * u,
      borderRadius: 16 * u,
      alignItems: "center",
      justifyContent: "center",
    },
    shortcutLabel: {
      fontFamily: font.demi,
      fontSize: 12 * u,
      lineHeight: 16 * u,
      color: colors.ink,
      textAlign: "center",
      marginTop: 10 * u,
    },
    helpTitle: { marginTop: 36 * u, paddingHorizontal: 24 * u },
    options: {
      marginHorizontal: 24 * u,
      marginTop: 16 * u,
      borderWidth: 1,
      borderColor: colors.divider,
      borderRadius: 22 * u,
      paddingHorizontal: 16 * u,
      backgroundColor: colors.white,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12 * u,
      paddingVertical: 19 * u,
      minHeight: 88 * u,
    },
    optionIcon: {
      width: 46 * u,
      height: 46 * u,
      borderRadius: 16 * u,
      alignItems: "center",
      justifyContent: "center",
    },
    phoneIcon: { backgroundColor: colors.turquoise },
    whatsappIcon: { backgroundColor: colors.turquoise },
    optionCopy: { flex: 1, gap: 5 * u },
    optionTitle: { fontFamily: font.demi, fontSize: 15 * u, color: colors.ink },
    optionDescription: {
      fontFamily: font.regular,
      fontSize: 12 * u,
      color: colors.textSecondary,
    },
    divider: { height: 1, backgroundColor: colors.divider },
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
