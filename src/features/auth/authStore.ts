import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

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
  resetAuth: () => void;
};

// Immer: a setter changes `state` directly, and Immer makes the new state from that.
export const useAuthStore = create<AuthStore>()(
  immer((set, get) => ({
    ...initialState,
    setAuth: (patch) =>
      set((state) => {
        Object.assign(state, patch);
      }),
    getAuth: () => get(),
    resetAuth: () =>
      set((state) => {
        Object.assign(state, initialState);
      }),
  })),
);
