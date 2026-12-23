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
  /**
   * Goes up whenever a sign-in starts or the session closes. Async work remembers the number it started with: if it
   * differs afterwards, the user moved on and the result must not touch the session.
   */
  private generation = 0;
  private refreshInFlight: Promise<CustomerSession> | null = null;
  /** A rotation that was still running when the session closed; biometric sign-in waits for it (see closeSession). */
  private rotationSettling: Promise<void> = Promise.resolve();
  private biometricSignInSettling: Promise<void> = Promise.resolve();
  private signingOut: Promise<void> | null = null;
  /** The saved part of useAuthStore is being read. A sign-in waits for it, or the old value would replace the new one. */
  private hydration: Promise<void> = Promise.resolve();
  private vault = new BiometricVault();
  private revoker = new TokenRevoker();

  constructor() {
    // A new instance holds no session, whatever the store said before. Only when needed: every setAuth is also saved,
    // and before the hydration that would replace the saved value.
    const { getAuth, setAuth } = useAuthStore.getState();
    if (getAuth().signedIn) setAuth({ signedIn: false });
  }

  initialize = async (): Promise<void> => {
    const generation = this.generation;
    // Settles even when SecureStore cannot be read; biometrics then stay off.
    this.hydration = Promise.resolve(useAuthStore.persist.rehydrate());
    await this.hydration;
    try {
      const canEnableBiometrics = await isBiometricAvailable();
      const biometricsEnabled = canEnableBiometrics && useAuthStore.getState().getAuth().biometricsEnabled;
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
    await this.hydration;
    const session = await loginCustomer(credentials);
    this.assertCurrent(generation);

    // A credential sign-in may switch accounts. Invalidate the old device unlock before entering Home.
    await this.forgetBiometrics();
    this.assertCurrent(generation);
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
      this.assertCurrent(generation, signal);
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
    this.assertCurrent(generation, signal);
    if (!token) {
      await this.forgetBiometrics().catch(() => undefined);
      throw sessionExpired();
    }
    // The only prompt: reading the token itself does not ask.
    await verifyBiometric("Verifikasi biometrik untuk masuk");
    this.assertCurrent(generation, signal);

    let session: CustomerSession;
    try {
      session = await refreshCustomer(token);
    } catch (err) {
      if (generation === this.generation && isUnauthorized(err)) {
        await this.forgetBiometrics();
        throw sessionExpired();
      }
      throw err;
    }
    this.assertCurrent(generation);
    // Before looking at the signal: the server already revoked the old token, so the next sign-in needs this one.
    await this.rememberForBiometrics(session.refreshToken).catch(() => undefined);
    this.assertCurrent(generation, signal);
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
      this.assertCurrent(generation);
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
    const keepForBiometrics = useAuthStore.getState().getAuth().biometricsEnabled;
    const liveToken = this.closeSession();
    if (!keepForBiometrics) this.revoke(liveToken);
  };

  /**
   * Log out: the session closes at once (the dashboard disappears in the same tick), the biometric marker and key are
   * deleted, and the refresh token is revoked in the background with retries. Rejects only when the biometric vault
   * could not be cleared; the app then refuses the leftover key and clears it again on the next start.
   */
  signOut = (): Promise<void> => {
    if (this.signingOut) return this.signingOut;
    this.revoke(this.closeSession());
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

  private assertCurrent(generation: number, signal?: AbortSignal): void {
    if (generation !== this.generation || signal?.aborted) throw sessionExpired();
  }

  /** Ends the session at once. Resolves to the refresh token still valid on the server: a running rotation replaces it. */
  private closeSession(): Promise<string> | null {
    const current = this.session;
    const rotation = this.refreshInFlight;
    if (rotation) {
      this.rotationSettling = rotation.then(
        () => undefined,
        () => undefined,
      );
    }
    this.generation += 1;
    this.session = null;
    this.refreshInFlight = null;
    useAuthStore.getState().setAuth({ signedIn: false });

    if (!current) return null;
    if (!rotation) return Promise.resolve(current.refreshToken);
    return rotation.then(
      (updated) => updated.refreshToken,
      () => current.refreshToken,
    );
  }

  private revoke(liveToken: Promise<string> | null): void {
    void liveToken?.then((token) => this.revoker.revoke(token));
  }

  private async refreshSession(
    current: CustomerSession,
    generation: number,
  ): Promise<CustomerSession> {
    let updated: CustomerSession;
    try {
      updated = await refreshCustomer(current.refreshToken);
    } catch (err) {
      if (generation === this.generation && isUnauthorized(err)) {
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
