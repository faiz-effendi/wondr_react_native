import * as LocalAuthentication from 'expo-local-authentication';
import type { LocalAuthenticationError } from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

/**
 * Refresh token for biometric sign-in. The fingerprint is a gate (expo-local-authentication) in front of this item, not
 * a property of it: an item with requireAuthentication prompts on every read *and* write on Android, and the token must
 * be rewritten after each rotation (the server revokes the old one), which meant two prompts per sign-in and prompts in
 * the middle of a session. Still encrypted with the Android Keystore / iOS Keychain, readable by this app only.
 */
const TOKEN_KEY = 'wondr.customer.session';
const tokenOptions: SecureStore.SecureStoreOptions = {
  keychainService: 'wondr.customer.session',
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
/** "1" once a token was stored completely. A token without it is never used. */
const MARKER_KEY = 'wondr.customer.biometricEnabled';
/** Earlier versions kept the token here. Never read, only deleted together with the rest. */
const LEGACY_KEY = 'wondr.customer.refresh';
const legacyOptions: SecureStore.SecureStoreOptions = { keychainService: 'wondr.customer.biometric' };

/** The fingerprint check was cancelled or failed. Not an ApiError: the stored token stays and the user can retry. */
export class BiometricVerificationError extends Error {
  reason: LocalAuthenticationError;

  constructor(reason: LocalAuthenticationError) {
    super('Biometric verification failed');
    this.name = 'BiometricVerificationError';
    this.reason = reason;
  }
}

/** Strong (class 3) biometrics are enrolled and the token can be stored. */
export async function isBiometricAvailable(): Promise<boolean> {
  return (
    (await SecureStore.isAvailableAsync()) &&
    (await LocalAuthentication.getEnrolledLevelAsync()) >= LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG
  );
}

/** One system prompt: strong biometrics only, no device PIN fallback. */
export async function verifyBiometric(promptMessage: string): Promise<void> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Batal',
    disableDeviceFallback: true,
    biometricsSecurityLevel: 'strong',
  });
  if (!result.success) throw new BiometricVerificationError(result.error);
}

/** Keeps one refresh token on the device. It never prompts: the caller asks for the fingerprint first. */
export class BiometricVault {
  /** Writes and deletes run one after another, in the order they were asked for. */
  private queue: Promise<void> = Promise.resolve();
  /** The last cleanup did not finish: the leftover token may be revoked and must not be used. */
  private cleanupPending = false;

  async isEnabled(): Promise<boolean> {
    return (await SecureStore.getItemAsync(MARKER_KEY)) === '1';
  }

  /**
   * The stored token once running writes are done, or null when there is none that may be used. A revoked token left
   * by a failed logout must never reach /refresh: reusing it makes the server revoke every session of the customer.
   */
  async read(): Promise<string | null> {
    await this.queue;
    if (!(await this.isEnabled()) || this.cleanupPending) return null;
    return SecureStore.getItemAsync(TOKEN_KEY, tokenOptions);
  }

  /** Resolves to false when nothing was stored: the session changed while the write was queued, or no SecureStore. */
  save(token: string, isCurrent: () => boolean): Promise<boolean> {
    return this.enqueue(async () => {
      if (!isCurrent() || !(await SecureStore.isAvailableAsync())) return false;
      try {
        await SecureStore.setItemAsync(TOKEN_KEY, token, tokenOptions);
        await SecureStore.setItemAsync(MARKER_KEY, '1');
        this.cleanupPending = false;
        return true;
      } catch (err) {
        // In the same turn: a queued cleanup could delete the token of a newer save.
        await this.deleteAll().catch(() => undefined);
        throw err;
      }
    });
  }

  clear(): Promise<void> {
    return this.enqueue(async () => {
      if (await SecureStore.isAvailableAsync()) await this.deleteAll();
    });
  }

  /** Startup cleanup of a token whose marker is gone. Checked in the queue, so it never races a new save. */
  removeOrphan(): Promise<void> {
    return this.enqueue(async () => {
      if (await this.isEnabled()) return;
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY, tokenOptions),
        SecureStore.deleteItemAsync(LEGACY_KEY, legacyOptions),
      ]);
      this.cleanupPending = false;
    }).catch(() => undefined);
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const task = this.queue.then(work);
    this.queue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }

  /** Deletes every item independently, so one failure never keeps the others. */
  private async deleteAll(): Promise<void> {
    const results = await Promise.allSettled([
      SecureStore.deleteItemAsync(MARKER_KEY),
      SecureStore.deleteItemAsync(TOKEN_KEY, tokenOptions),
      SecureStore.deleteItemAsync(LEGACY_KEY, legacyOptions),
    ]);
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    this.cleanupPending = failure !== undefined;
    if (failure) throw failure.reason;
  }
}
