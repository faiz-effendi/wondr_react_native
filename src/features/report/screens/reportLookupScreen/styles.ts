import { StyleSheet } from "react-native";

export function createStyles(u: number) {
  return StyleSheet.create({
    keyboard: { flex: 1 },
    content: { paddingHorizontal: 24 * u, paddingTop: 16 * u, gap: 16 * u },
    field: { marginTop: 10 * u, gap: 8 * u },
    button: { marginTop: 10 * u },
  });
}
