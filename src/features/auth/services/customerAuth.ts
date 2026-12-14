import * as SecureStore from "expo-secure-store";
import { ApiError } from "@/lib/http/httpClient";
import {
  loginCustomer,
  logoutCustomer,
  refreshCustomer,
} from "../api/customerAuthApi";
import type {
  CustomerCredentials,
  CustomerSession,
} from "../api/customerAuthApi";

const BIOMETRIC_KEY = "wondr.customer.refresh";
const BIOMETRIC_MARKER = "wondr.customer.biometricEnabled";
const biometricOptions: SecureStore.SecureStoreOptions = {
  keychainService: "wondr.customer.biometric",
  requireAuthentication: true,
  authenticationPrompt: "Verifikasi biometrik untuk masuk",
};
const MIN_ACCESS_LIFETIME_MS = 30_000;

const sessionExpired = () =>
  new ApiError(401, "CUSTOMER_SESSION_EXPIRED", "Customer sign-in required");

interface CustomerAuthState {
  signedIn: boolean;
  canEnableBiometrics: boolean;
  biometricsEnabled: boolean;
}

export class CustomerAuth {
  private state: CustomerAuthState = {
    signedIn: false,
    canEnableBiometrics: false,
    biometricsEnabled: false,
  };
  private listeners = new Set<() => void>();
  private session: CustomerSession | null = null;
  private generation = 0;
  private refreshInFlight: Promise<CustomerSession> | null = null;
  private vaultUpdate: Promise<void> = Promise.resolve();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): CustomerAuthState => this.state;

  private update(patch: Partial<CustomerAuthState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  initialize = async (): Promise<void> => {
    const generation = this.generation;
    try {
      const canEnableBiometrics =
        (await SecureStore.isAvailableAsync()) &&
        SecureStore.canUseBiometricAuthentication();
      const marker = canEnableBiometrics
        ? await SecureStore.getItemAsync(BIOMETRIC_MARKER)
        : null;
      if (generation === this.generation) {
        this.update({ canEnableBiometrics, biometricsEnabled: marker === "1" });
      }
    } catch {
      // Credentials remain available if the device cannot inspect its biometric store.
    }
  };

  signIn = async (credentials: CustomerCredentials): Promise<void> => {
    const generation = ++this.generation;
    const session = await loginCustomer(credentials);
    if (generation !== this.generation) throw sessionExpired();

    // A credential sign-in may switch accounts. Invalidate the old device unlock before entering Home.
    await this.configureBiometrics(null);
    if (generation !== this.generation) throw sessionExpired();
    this.session = session;
    this.update({ signedIn: true });
  };

  enableBiometrics = async (): Promise<void> => {
    const session = this.session;
    if (!session || !this.state.canEnableBiometrics) throw sessionExpired();
    await this.configureBiometrics(session.refreshToken);
  };

  signInWithBiometrics = async (): Promise<void> => {
    const generation = ++this.generation;
    const token = await SecureStore.getItemAsync(
      BIOMETRIC_KEY,
      biometricOptions,
    );
    if (generation !== this.generation) throw sessionExpired();
    if (!token) {
      await this.configureBiometrics(null);
      throw sessionExpired();
    }

    let session: CustomerSession;
    try {
      session = await refreshCustomer(token);
    } catch (err) {
      if (
        generation === this.generation &&
        err instanceof ApiError &&
        err.status === 401
      ) {
        await this.configureBiometrics(null);
        throw sessionExpired();
      }
      throw err;
    }
    if (generation !== this.generation) throw sessionExpired();
    await this.configureBiometrics(session.refreshToken).catch(() => undefined);
    if (generation !== this.generation) throw sessionExpired();
    this.session = session;
    this.update({ signedIn: true });
  };

  getAccessToken = async (rejectedToken?: string): Promise<string> => {
    const current = this.session;
    if (!current) throw sessionExpired();
    const generation = this.generation;
    if (
      !this.refreshInFlight &&
      current.accessToken !== rejectedToken &&
      current.expiresAt - Date.now() > MIN_ACCESS_LIFETIME_MS
    ) {
      return current.accessToken;
    }

    const pending =
      this.refreshInFlight ?? this.refreshSession(current, generation);
    this.refreshInFlight = pending;
    try {
      const updated = await pending;
      if (generation !== this.generation) throw sessionExpired();
      return updated.accessToken;
    } finally {
      if (this.refreshInFlight === pending) this.refreshInFlight = null;
    }
  };

  lock = (): void => {
    this.generation += 1;
    this.session = null;
    this.refreshInFlight = null;
    this.update({ signedIn: false });
  };

  signOut = async (): Promise<void> => {
    const current = this.session;
    const refreshing = this.refreshInFlight;
    this.lock();

    const revoke = async () => {
      const refreshed = await refreshing?.catch(() => null);
      const refreshToken = refreshed?.refreshToken ?? current?.refreshToken;
      if (refreshToken)
        await logoutCustomer(refreshToken).catch(() => undefined);
    };
    await Promise.all([this.configureBiometrics(null), revoke()]);
  };

  private async refreshSession(
    current: CustomerSession,
    generation: number,
  ): Promise<CustomerSession> {
    let updated: CustomerSession;
    try {
      updated = await refreshCustomer(current.refreshToken);
    } catch (err) {
      if (
        generation === this.generation &&
        err instanceof ApiError &&
        err.status === 401
      ) {
        this.lock();
        await this.configureBiometrics(null).catch(() => undefined);
        throw sessionExpired();
      }
      throw err;
    }
    if (generation === this.generation) {
      this.session = updated;
      if (this.state.biometricsEnabled) {
        await this.configureBiometrics(updated.refreshToken).catch(
          () => undefined,
        );
      }
    }
    return updated;
  }

  private configureBiometrics(token: string | null): Promise<void> {
    const generation = this.generation;
    if (!token) this.update({ biometricsEnabled: false });

    const update = this.vaultUpdate.then(async () => {
      // A newer sign-out or sign-in can invalidate a queued biometric write.
      if (token && generation !== this.generation) return;
      if (!(await SecureStore.isAvailableAsync())) return;
      if (!token) {
        await this.clearBiometricVault();
        return;
      }
      try {
        await SecureStore.setItemAsync(BIOMETRIC_KEY, token, biometricOptions);
        await SecureStore.setItemAsync(BIOMETRIC_MARKER, "1");
        if (generation === this.generation)
          this.update({ biometricsEnabled: true });
      } catch (err) {
        if (generation === this.generation)
          this.update({ biometricsEnabled: false });
        await this.clearBiometricVault().catch(() => undefined);
        throw err;
      }
    });
    this.vaultUpdate = update.catch(() => undefined);
    return update;
  }

  private async clearBiometricVault(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(BIOMETRIC_MARKER),
      SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions),
    ]);
  }
}
