import { StyleSheet } from "react-native";
import { colors } from "@/shared/theme/colors";
import { font } from "@/shared/theme/fonts";

export const reportBodyText = (u: number) => ({
  color: colors.textSecondary,
  fontFamily: font.regular,
  fontSize: 14 * u,
  lineHeight: 20 * u,
});

export function createReportDetailStyles(u: number) {
  return StyleSheet.create({
    card: {
      padding: 16 * u,
      gap: 12 * u,
      borderRadius: 20 * u,
      borderWidth: 1,
      borderColor: colors.heroBorder,
      backgroundColor: colors.white,
    },
    cardHeader: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8 * u,
    },
    reportNumber: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6 * u,
      flexShrink: 1,
    },
    reportNumberText: {
      flexShrink: 1,
      color: colors.ink,
      fontFamily: font.demi,
      fontSize: 14 * u,
    },
    heading: {
      color: colors.ink,
      fontFamily: font.bold,
      fontSize: 20 * u,
      lineHeight: 26 * u,
    },
    subheading: { color: colors.ink, fontFamily: font.bold, fontSize: 17 * u },
    infoRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 12 * u,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      paddingTop: 8 * u,
    },
    small: {
      color: colors.textSecondary,
      fontFamily: font.regular,
      fontSize: 13 * u,
      lineHeight: 18 * u,
    },
    value: {
      flexShrink: 1,
      textAlign: "right",
      color: colors.ink,
      fontFamily: font.demi,
      fontSize: 13 * u,
      lineHeight: 18 * u,
    },
    progressCard: { backgroundColor: colors.selected },
    bodyText: reportBodyText(u),
  });
}
