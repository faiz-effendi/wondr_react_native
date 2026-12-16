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
/** Delays between attempts to revoke a refresh token after logout or lock; the last one repeats. */
const REVOKE_RETRY_MS = [5_000, 15_000, 60_000, 120_000];

const sessionExpired = () =>
  new ApiError(401, "CUSTOMER_SESSION_EXPIRED", "Customer sign-in required");

/** A failed revocation is retried unless the server can never accept the request (4xx other than 408/429). */
function isPermanentFailure(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    err.status >= 400 &&
    err.status < 500 &&
    err.status !== 408 &&
    err.status !== 429
  );
}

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
  /** A rotation that was still running when the session closed; biometric sign-in waits for it (see closeSession). */
  private rotationSettling: Promise<void> = Promise.resolve();
  private vaultUpdate: Promise<void> = Promise.resolve();
  /** The last vault cleanup did not finish: the biometric key must not be used until it does. */
  private vaultCleanupPending = false;
  private signingOut: Promise<void> | null = null;
  // Refresh tokens to revoke on the server. Memory only: a token is never written back to the device after logout.
  private pendingRevocations = new Set<string>();
  private revokeTimer: ReturnType<typeof setTimeout> | null = null;
  private revokeAttempt = 0;
  private revoking = false;
  private revokeAgain = false;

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
      // A logout whose cleanup failed (or was interrupted) can leave the biometric key without its marker.
      if (canEnableBiometrics && marker !== "1") void this.removeOrphanKey();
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
    // A rotation that ran across a lock rewrites the vault first; reading before it lands would send a revoked token.
    await this.rotationSettling;
    await this.vaultUpdate;
    if (generation !== this.generation) throw sessionExpired();

    // The key is used only while its marker is set and no cleanup is pending: a revoked token left behind by a failed
    // logout must never reach /refresh, where reusing it makes the server revoke every session of the customer.
    const marker = await SecureStore.getItemAsync(BIOMETRIC_MARKER);
    if (generation !== this.generation) throw sessionExpired();
    if (marker !== "1" || this.vaultCleanupPending) {
      await this.configureBiometrics(null).catch(() => undefined);
      throw sessionExpired();
    }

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

  /**
   * Android back from the dashboard: closes the session but keeps the biometric unlock. Without biometrics nothing on
   * the device can use the refresh token again, so it is revoked on the server.
   */
  lock = (): void => {
    const current = this.session;
    const refreshing = this.refreshInFlight;
    const keepForBiometrics = this.state.biometricsEnabled;
    this.closeSession();
    if (current && !keepForBiometrics) void this.revokeLatest(current.refreshToken, refreshing);
  };

  /**
   * Log out: the session closes at once (the dashboard disappears in the same tick), the biometric marker and key are
   * deleted, and the refresh token is revoked in the background with retries. Rejects only when the biometric vault
   * could not be cleared; the app then refuses the leftover key and clears it again on the next start.
   */
  signOut = (): Promise<void> => {
    if (this.signingOut) return this.signingOut;
    const current = this.session;
    const refreshing = this.refreshInFlight;
    this.closeSession();
    if (current) void this.revokeLatest(current.refreshToken, refreshing);

    const task = this.configureBiometrics(null);
    this.signingOut = task;
    const done = () => {
      if (this.signingOut === task) this.signingOut = null;
    };
    task.then(done, done);
    return task;
  };

  /** Retries revocations left over from an offline logout; the app calls it when it returns to the foreground. */
  retryRevocations = (): void => {
    if (this.pendingRevocations.size > 0) void this.flushRevocations();
  };

  private closeSession(): void {
    if (this.refreshInFlight) {
      this.rotationSettling = this.refreshInFlight.then(
        () => undefined,
        () => undefined,
      );
    }
    this.generation += 1;
    this.session = null;
    this.refreshInFlight = null;
    this.update({ signedIn: false });
  }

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
        // The server already refused this token: nothing to revoke.
        this.closeSession();
        await this.configureBiometrics(null).catch(() => undefined);
        throw sessionExpired();
      }
      throw err;
    }
    if (generation === this.generation) this.session = updated;
    // The rotation revoked the old token, so the vault must follow it even if the app locked meanwhile (a lock keeps
    // biometrics). Logout and a new sign-in switch biometricsEnabled off first, so they are never rewritten here.
    if (this.state.biometricsEnabled) {
      await this.configureBiometrics(updated.refreshToken).catch(
        () => undefined,
      );
    }
    return updated;
  }

  /** Revokes the live refresh token: the result of a rotation that was running, else the token held at close. */
  private async revokeLatest(
    token: string,
    refreshing: Promise<CustomerSession> | null,
  ): Promise<void> {
    const refreshed = refreshing ? await refreshing.catch(() => null) : null;
    this.pendingRevocations.add(refreshed?.refreshToken ?? token);
    this.revokeAttempt = 0;
    void this.flushRevocations();
  }

  private async flushRevocations(): Promise<void> {
    if (this.revoking) {
      this.revokeAgain = true;
      return;
    }
    this.revoking = true;
    if (this.revokeTimer) clearTimeout(this.revokeTimer);
    this.revokeTimer = null;
    let failed = false;
    try {
      do {
        this.revokeAgain = false;
        for (const token of [...this.pendingRevocations]) {
          try {
            // POST /wondr/auth/logout is idempotent and answers { revoked: true } even for an unknown token.
            await logoutCustomer(token);
            this.pendingRevocations.delete(token);
          } catch (err) {
            if (isPermanentFailure(err)) this.pendingRevocations.delete(token);
            else failed = true;
          }
        }
      } while (this.revokeAgain);
    } finally {
      this.revoking = false;
    }
    if (failed && this.pendingRevocations.size > 0) {
      const delay =
        REVOKE_RETRY_MS[Math.min(this.revokeAttempt, REVOKE_RETRY_MS.length - 1)] ?? 120_000;
      this.revokeAttempt += 1;
      this.revokeTimer = setTimeout(() => {
        this.revokeTimer = null;
        void this.flushRevocations();
      }, delay);
    }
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
        this.vaultCleanupPending = false;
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

  /** Deletes the marker and the key independently, so one failure never keeps the other. */
  private async clearBiometricVault(): Promise<void> {
    const results = await Promise.allSettled([
      SecureStore.deleteItemAsync(BIOMETRIC_MARKER),
      SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions),
    ]);
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );
    this.vaultCleanupPending = failure !== undefined;
    if (failure) throw failure.reason;
  }

  /** Startup cleanup of a biometric key whose marker is gone. Re-checked in the queue so it never races a new opt-in. */
  private removeOrphanKey(): Promise<void> {
    const task = this.vaultUpdate.then(async () => {
      if ((await SecureStore.getItemAsync(BIOMETRIC_MARKER)) === "1") return;
      await SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions);
      this.vaultCleanupPending = false;
    });
    this.vaultUpdate = task.catch(() => undefined);
    return task.catch(() => undefined);
  }
}
