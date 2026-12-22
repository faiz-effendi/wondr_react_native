import { create } from 'zustand';

/** What the UI needs to know about the customer session. Never put a token here. */
const initialState = { signedIn: false, canEnableBiometrics: false, biometricsEnabled: false };
type AuthState = typeof initialState;

// The return types are required: without them TypeScript cannot infer a store that refers to itself.
export const useAuthStore = create(() => ({
  ...initialState,
  /** CustomerAuth only: the UI must not claim a session that has no token. */
  setAuth: (patch: Partial<AuthState>): void => useAuthStore.setState(patch),
  /** The values right now, for event handlers and flows. In render, select a field instead. */
  getAuth: (): AuthState => useAuthStore.getState(),
  resetAuth: (): void => useAuthStore.setState(initialState),
}));
