import * as LocalAuthentication from "expo-local-authentication";
import type { LocalAuthenticationError } from "expo-local-authentication";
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

/**
 * Refresh token for biometric sign-in. The fingerprint is a gate (expo-local-authentication) in front of this item, not
 * a property of it: an item with requireAuthentication prompts on every read *and* write on Android, and the token must
 * be rewritten after each rotation (the server revokes the old one), which meant two prompts per sign-in and prompts in
 * the middle of a session. Still encrypted with the Android Keystore / iOS Keychain, readable by this app only.
 */
const SESSION_KEY = "wondr.customer.session";
const sessionOptions: SecureStore.SecureStoreOptions = {
  keychainService: "wondr.customer.session",
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
const BIOMETRIC_MARKER = "wondr.customer.biometricEnabled";
/** Earlier versions kept the token here, bound to the fingerprint. Read once to migrate, then deleted. */
const LEGACY_KEY = "wondr.customer.refresh";
const legacyOptions: SecureStore.SecureStoreOptions = {
  keychainService: "wondr.customer.biometric",
  requireAuthentication: true,
  authenticationPrompt: "Verifikasi biometrik untuk masuk",
};
const MIN_ACCESS_LIFETIME_MS = 30_000;
/** Delays between attempts to revoke a refresh token after logout or lock; the last one repeats. */
const REVOKE_RETRY_MS = [5_000, 15_000, 60_000, 120_000];

const sessionExpired = () =>
  new ApiError(401, "CUSTOMER_SESSION_EXPIRED", "Customer sign-in required");

/** The fingerprint check was cancelled or failed. Not an ApiError: the stored token stays and the user can retry. */
export class BiometricVerificationError extends Error {
  reason: LocalAuthenticationError;

  constructor(reason: LocalAuthenticationError) {
    super("Biometric verification failed");
    this.name = "BiometricVerificationError";
    this.reason = reason;
  }
}

/** One system prompt: strong (class 3) biometrics only, no device PIN fallback, as the Keystore-bound key required. */
async function verifyBiometric(promptMessage: string): Promise<void> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: "Batal",
    disableDeviceFallback: true,
    biometricsSecurityLevel: "strong",
  });
  if (!result.success) throw new BiometricVerificationError(result.error);
}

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
  private biometricSignInSettling: Promise<void> = Promise.resolve();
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
        (await LocalAuthentication.getEnrolledLevelAsync()) >=
          LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG;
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
    // The only prompt of the opt-in: storing the token itself no longer asks.
    await verifyBiometric("Verifikasi biometrik untuk mengaktifkan");
    // Store the live token: a rotation may have run while the prompt was open (the old token is then revoked).
    await this.refreshInFlight?.catch(() => undefined);
    const current = this.session;
    if (!current) throw sessionExpired();
    await this.configureBiometrics(current.refreshToken);
    const latest = this.session;
    if (latest && latest.refreshToken !== current.refreshToken) {
      await this.configureBiometrics(latest.refreshToken);
    }
  };

  signInWithBiometrics = (signal?: AbortSignal): Promise<void> => {
    const generation = this.generation;
    const task = this.biometricSignInSettling.then(() => {
      if (generation !== this.generation || signal?.aborted) throw sessionExpired();
      return this.restoreBiometricSession(signal);
    });
    this.biometricSignInSettling = task.catch(() => undefined);
    return task;
  };

  private async restoreBiometricSession(signal?: AbortSignal): Promise<void> {
    const generation = ++this.generation;
    // A rotation that ran across a lock rewrites the vault first; reading before it lands would send a revoked token.
    await this.rotationSettling;
    await this.vaultUpdate;
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();

    // The key is used only while its marker is set and no cleanup is pending: a revoked token left behind by a failed
    // logout must never reach /refresh, where reusing it makes the server revoke every session of the customer.
    const marker = await SecureStore.getItemAsync(BIOMETRIC_MARKER);
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
    if (marker !== "1" || this.vaultCleanupPending) {
      await this.configureBiometrics(null).catch(() => undefined);
      throw sessionExpired();
    }

    // Exactly one prompt: the fingerprint gate, or (once, when migrating) the legacy item's own prompt.
    let token = await SecureStore.getItemAsync(SESSION_KEY, sessionOptions);
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
    if (token) {
      await verifyBiometric("Verifikasi biometrik untuk masuk");
    } else {
      token = await SecureStore.getItemAsync(LEGACY_KEY, legacyOptions);
    }
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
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
    // The server may have rotated the token before the user left. Keep the vault current for the next sign-in.
    await this.configureBiometrics(session.refreshToken).catch(() => undefined);
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
    this.session = session;
    this.update({ signedIn: true });
  }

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
   * "Keluar" (Android back from the dashboard): closes the session but keeps the biometric unlock, so the next sign-in
   * can use the fingerprint. Without biometrics nothing on the device can use the refresh token again, so it is revoked
   * on the server. Unlike signOut, the biometric marker and key stay.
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
        await SecureStore.setItemAsync(SESSION_KEY, token, sessionOptions);
        await SecureStore.setItemAsync(BIOMETRIC_MARKER, "1");
        this.vaultCleanupPending = false;
        // Migration: the fingerprint-bound copy is never needed again (deleting it does not prompt).
        await SecureStore.deleteItemAsync(LEGACY_KEY, legacyOptions).catch(() => undefined);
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

  /** Deletes the marker and both token items independently, so one failure never keeps the others. */
  private async clearBiometricVault(): Promise<void> {
    const results = await Promise.allSettled([
      SecureStore.deleteItemAsync(BIOMETRIC_MARKER),
      SecureStore.deleteItemAsync(SESSION_KEY, sessionOptions),
      SecureStore.deleteItemAsync(LEGACY_KEY, legacyOptions),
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
      await Promise.all([
        SecureStore.deleteItemAsync(SESSION_KEY, sessionOptions),
        SecureStore.deleteItemAsync(LEGACY_KEY, legacyOptions),
      ]);
      this.vaultCleanupPending = false;
    });
    this.vaultUpdate = task.catch(() => undefined);
    return task.catch(() => undefined);
  }
}
