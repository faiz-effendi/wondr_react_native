import { StyleSheet } from "react-native";
import { colors } from "@/shared/theme/colors";
import { font } from "@/shared/theme/fonts";

import { reportBodyText } from "../../components/reportDetailStyles";

export function createStyles(u: number) {
  return StyleSheet.create({
    keyboard: { flex: 1 },
    content: { paddingHorizontal: 24 * u, paddingTop: 16 * u, gap: 16 * u },
    hint: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12 * u,
      padding: 14 * u,
      borderRadius: 20 * u,
      borderWidth: 1,
      borderColor: colors.heroBorder,
      backgroundColor: colors.selected,
    },
    iconTile: {
      width: 44 * u,
      height: 44 * u,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 14 * u,
      backgroundColor: colors.lighterTurquoise,
    },
    hintText: {
      flex: 1,
      color: colors.ink,
      fontFamily: font.demi,
      fontSize: 15 * u,
      lineHeight: 20 * u,
    },
    field: { marginTop: 10 * u, gap: 8 * u },
    label: { color: colors.ink, fontFamily: font.demi, fontSize: 16 * u },
    input: {
      minHeight: 50 * u,
      paddingHorizontal: 16 * u,
      paddingVertical: 10 * u,
      borderWidth: 1.5,
      borderColor: colors.line,
      borderRadius: 14 * u,
      color: colors.ink,
      fontFamily: font.regular,
      fontSize: 15 * u,
    },
    inputError: { borderColor: colors.danger },
    button: { marginTop: 10 * u },
    alert: {
      padding: 14 * u,
      gap: 4 * u,
      borderRadius: 14 * u,
      backgroundColor: colors.rose,
    },
    alertTitle: {
      color: colors.dangerText,
      fontFamily: font.bold,
      fontSize: 15 * u,
    },
    alertBody: {
      color: colors.dangerText,
      fontFamily: font.regular,
      fontSize: 14 * u,
      lineHeight: 19 * u,
    },
    bodyText: reportBodyText(u),
  });
}
