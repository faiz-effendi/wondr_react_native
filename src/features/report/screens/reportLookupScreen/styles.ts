import { StyleSheet } from "react-native";

export function createStyles(u: number) {
  return StyleSheet.create({
    content: { flexGrow: 1, paddingHorizontal: 24 * u, paddingTop: 16 * u, gap: 16 * u },
    field: { marginTop: 10 * u, gap: 8 * u },
    // Above `outside`, which is above the rest of the form.
    numberField: { zIndex: 2 },
    history: { position: "absolute", top: "100%", left: 0, right: 0, marginTop: 8 * u },
    outside: { ...StyleSheet.absoluteFill, zIndex: 1 },
    button: { marginTop: 10 * u },
  });
}
