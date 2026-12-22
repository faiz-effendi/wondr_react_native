import { ApiError } from "@/lib/http/httpClient";
import { isUnauthorized } from "@/lib/http/apiErrors";
import { useAuthStore } from "../authStore";
import { loginCustomer, refreshCustomer } from "../api/customerAuthApi";
import type {
  CustomerCredentials,
  CustomerSession,
} from "../api/customerAuthApi";
import {
  BiometricVault,
  isBiometricAvailable,
  verifyBiometric,
} from "./biometricVault";
import { TokenRevoker } from "./tokenRevoker";

const MIN_ACCESS_LIFETIME_MS = 30_000;

const sessionExpired = () =>
  new ApiError(401, "CUSTOMER_SESSION_EXPIRED", "Customer sign-in required");

/** Owns the tokens. The UI reads the outcome from useAuthStore, which only this class writes. */
export class CustomerAuth {
  private session: CustomerSession | null = null;
  private generation = 0;
  private refreshInFlight: Promise<CustomerSession> | null = null;
  /** A rotation that was still running when the session closed; biometric sign-in waits for it (see closeSession). */
  private rotationSettling: Promise<void> = Promise.resolve();
  private biometricSignInSettling: Promise<void> = Promise.resolve();
  private signingOut: Promise<void> | null = null;
  private vault = new BiometricVault();
  private revoker = new TokenRevoker();

  constructor() {
    // A new instance holds no session, whatever the store said before.
    useAuthStore.getState().resetAuth();
  }

  initialize = async (): Promise<void> => {
    const generation = this.generation;
    try {
      const canEnableBiometrics = await isBiometricAvailable();
      const biometricsEnabled = canEnableBiometrics && (await this.vault.isEnabled());
      if (generation === this.generation) {
        useAuthStore.getState().setAuth({ canEnableBiometrics, biometricsEnabled });
      }
      // A logout whose cleanup failed (or was interrupted) can leave the token without its marker.
      if (canEnableBiometrics && !biometricsEnabled) void this.vault.removeOrphan();
    } catch {
      // Credentials remain available if the device cannot inspect its biometric store.
    }
  };

  signIn = async (credentials: CustomerCredentials): Promise<void> => {
    const generation = ++this.generation;
    const session = await loginCustomer(credentials);
    if (generation !== this.generation) throw sessionExpired();

    // A credential sign-in may switch accounts. Invalidate the old device unlock before entering Home.
    await this.forgetBiometrics();
    if (generation !== this.generation) throw sessionExpired();
    this.session = session;
    useAuthStore.getState().setAuth({ signedIn: true });
  };

  enableBiometrics = async (): Promise<void> => {
    const session = this.session;
    if (!session || !useAuthStore.getState().getAuth().canEnableBiometrics) throw sessionExpired();
    // The only prompt of the opt-in: storing the token itself no longer asks.
    await verifyBiometric("Verifikasi biometrik untuk mengaktifkan");
    // Store the live token: a rotation may have run while the prompt was open (the old token is then revoked).
    await this.refreshInFlight?.catch(() => undefined);
    const current = this.session;
    if (!current) throw sessionExpired();
    await this.rememberForBiometrics(current.refreshToken);
    const latest = this.session;
    if (latest && latest.refreshToken !== current.refreshToken) {
      await this.rememberForBiometrics(latest.refreshToken);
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
    const token = await this.vault.read();
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
    if (!token) {
      await this.forgetBiometrics().catch(() => undefined);
      throw sessionExpired();
    }
    // The only prompt: reading the token itself does not ask.
    await verifyBiometric("Verifikasi biometrik untuk masuk");
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();

    let session: CustomerSession;
    try {
      session = await refreshCustomer(token);
    } catch (err) {
      if (
        generation === this.generation &&
        isUnauthorized(err)
      ) {
        await this.forgetBiometrics();
        throw sessionExpired();
      }
      throw err;
    }
    if (generation !== this.generation) throw sessionExpired();
    // The server may have rotated the token before the user left. Keep the vault current for the next sign-in.
    await this.rememberForBiometrics(session.refreshToken).catch(() => undefined);
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
    this.session = session;
    useAuthStore.getState().setAuth({ signedIn: true });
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
    const keepForBiometrics = useAuthStore.getState().getAuth().biometricsEnabled;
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

    const task = this.forgetBiometrics();
    this.signingOut = task;
    const done = () => {
      if (this.signingOut === task) this.signingOut = null;
    };
    task.then(done, done);
    return task;
  };

  /** Retries revocations left over from an offline logout; the app calls it when it returns to the foreground. */
  retryRevocations = (): void => {
    this.revoker.retry();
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
    useAuthStore.getState().setAuth({ signedIn: false });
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
        isUnauthorized(err)
      ) {
        // The server already refused this token: nothing to revoke.
        this.closeSession();
        await this.forgetBiometrics().catch(() => undefined);
        throw sessionExpired();
      }
      throw err;
    }
    if (generation === this.generation) this.session = updated;
    // The rotation revoked the old token, so the vault must follow it even if the app locked meanwhile (a lock keeps
    // biometrics). Logout and a new sign-in switch biometricsEnabled off first, so they are never rewritten here.
    if (useAuthStore.getState().getAuth().biometricsEnabled) {
      await this.rememberForBiometrics(updated.refreshToken).catch(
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
    this.revoker.revoke(refreshed?.refreshToken ?? token);
  }

  /** Stores the token for the next biometric sign-in, unless a newer sign-in or sign-out comes first. */
  private async rememberForBiometrics(token: string): Promise<void> {
    const generation = this.generation;
    const isCurrent = () => generation === this.generation;
    try {
      const saved = await this.vault.save(token, isCurrent);
      if (saved && isCurrent()) useAuthStore.getState().setAuth({ biometricsEnabled: true });
    } catch (err) {
      if (isCurrent()) useAuthStore.getState().setAuth({ biometricsEnabled: false });
      throw err;
    }
  }

  /** Switches biometric sign-in off at once; the promise settles when the stored token is deleted. */
  private forgetBiometrics(): Promise<void> {
    useAuthStore.getState().setAuth({ biometricsEnabled: false });
    return this.vault.clear();
  }
}

/** The one session of the app. The class is exported for the tests. */
export const customerAuth = new CustomerAuth();
