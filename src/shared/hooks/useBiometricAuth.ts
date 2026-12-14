import { useCallback, useRef, useState } from "react";
import { Alert, Platform } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import type { LocalAuthenticationError } from "expo-local-authentication";

const errorMessages: Partial<Record<LocalAuthenticationError, string>> = {
  authentication_failed: "Sidik jari tidak cocok. Coba lagi.",
  lockout: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
  not_enrolled: "Sidik jari belum didaftarkan di perangkat.",
};
const silentErrors: LocalAuthenticationError[] = [
  "user_cancel",
  "system_cancel",
  "app_cancel",
];
const simulationAllowed = Platform.OS === "web" || __DEV__;

function confirmSimulation(promptMessage: string): Promise<boolean> {
  if (Platform.OS === "web")
    return Promise.resolve(
      window.confirm(`${promptMessage}\n\nSimulasikan verifikasi biometrik?`),
    );
  return new Promise<boolean>((resolve) => {
    Alert.alert(
      "Simulasi biometrik",
      `${promptMessage}\n\nSimulasikan verifikasi biometrik?`,
      [
        { text: "Batal", style: "cancel", onPress: () => resolve(false) },
        { text: "Verifikasi", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

interface AuthenticateOptions {
  promptMessage?: string;
}

export interface BiometricAuth {
  authenticate: (options?: AuthenticateOptions) => Promise<boolean>;
  authenticating: boolean;
  error: string;
  clearError: () => void;
}

export default function useBiometricAuth(): BiometricAuth {
  const [authenticating, setAuthenticating] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const clearError = useCallback(() => setError(""), []);

  const authenticate = useCallback(
    async ({
      promptMessage = "Verifikasi sidik jari",
    }: AuthenticateOptions = {}) => {
      if (busy.current) return false;
      busy.current = true;
      setAuthenticating(true);
      setError("");
      try {
        const hasHardware =
          Platform.OS !== "web" &&
          (await LocalAuthentication.hasHardwareAsync());
        if (!hasHardware) {
          if (simulationAllowed) return await confirmSimulation(promptMessage);
          setError("Perangkat tidak mendukung biometrik.");
          return false;
        }
        if (!(await LocalAuthentication.isEnrolledAsync())) {
          setError(
            "Sidik jari belum didaftarkan. Atur dulu di Pengaturan perangkat.",
          );
          return false;
        }
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage,
          cancelLabel: "Batal",
          disableDeviceFallback: true,
        });
        if (result.success) return true;
        if (!silentErrors.includes(result.error)) {
          setError(
            errorMessages[result.error] ??
              "Verifikasi biometrik tidak tersedia saat ini.",
          );
        }
        return false;
      } catch {
        setError("Verifikasi biometrik tidak tersedia saat ini.");
        return false;
      } finally {
        busy.current = false;
        setAuthenticating(false);
      }
    },
    [],
  );

  return { authenticate, authenticating, error, clearError };
}
