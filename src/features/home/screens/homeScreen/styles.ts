import { StyleSheet } from "react-native";
import { colors } from "@/shared/theme/colors";

export const createStyles = (u: number) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    picks: { marginTop: 25 * u },
    picksGrid: { marginHorizontal: 24 * u, marginTop: 18.5 * u },
    qrButton: {
      position: "absolute",
      alignSelf: "center",
      width: 80 * u,
      borderRadius: 26 * u,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.ink,
    },
  });
