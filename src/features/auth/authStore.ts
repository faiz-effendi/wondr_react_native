import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { secureStateStorage } from "@/lib/storage/secureStorage";

/** What the UI needs to know about the customer session. Never put a token here. */
const initialState = {
  signedIn: false,
  canEnableBiometrics: false,
  biometricsEnabled: false,
};
type AuthState = typeof initialState;

type AuthStore = AuthState & {
  /** CustomerAuth only: the UI must not claim a session that has no token. */
  setAuth: (patch: Partial<AuthState>) => void;
  /** The values right now, for event handlers and flows. In render, select a field instead. */
  getAuth: () => AuthState;
};

// Immer: a setter changes `state` directly, and Immer makes the new state from that.
export const useAuthStore = create<AuthStore>()(
  persist(
    immer((set, get) => ({
      ...initialState,
      setAuth: (patch) =>
        set((state) => {
          Object.assign(state, patch);
        }),
      getAuth: () => get(),
    })),
    {
      name: "wondr.auth",
      storage: createJSONStorage(() => secureStateStorage("auth")),
      // Never signedIn: after a restart there is no token, so the app would claim a session it does not have.
      partialize: (state) => ({ biometricsEnabled: state.biometricsEnabled }),
      // CustomerAuth.initialize() starts the hydration, so that a sign-in can wait for it.
      skipHydration: true,
    },
  ),
);
