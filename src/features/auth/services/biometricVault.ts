import * as LocalAuthentication from 'expo-local-authentication';
import type { LocalAuthenticationError } from 'expo-local-authentication';
import {
  getSecureItem,
  isSecureStorageAvailable,
  removeSecureItem,
  setSecureItem,
} from '@/lib/storage/secureStorage';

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
    (await isSecureStorageAvailable()) &&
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

/**
 * Keeps one refresh token on the device for biometric sign-in. It never prompts: the caller asks for the fingerprint
 * first. The fingerprint is a gate in front of the token, not a property of it: an item with requireAuthentication
 * prompts on every read *and* write on Android, and the token must be rewritten after each rotation (the server revokes
 * the old one), which meant two prompts per sign-in and prompts in the middle of a session. The token is still encrypted
 * with the Android Keystore / iOS Keychain, readable by this app only.
 */
export class BiometricVault {
  /** Writes and deletes run one after another, in the order they were asked for. */
  private queue: Promise<void> = Promise.resolve();
  /** The last cleanup did not finish: the leftover token may be revoked and must not be used. */
  private cleanupPending = false;

  async isEnabled(): Promise<boolean> {
    return (await getSecureItem('biometricEnabled')) === '1';
  }

  /**
   * The stored token once running writes are done, or null when there is none that may be used. A revoked token left
   * by a failed logout must never reach /refresh: reusing it makes the server revoke every session of the customer.
   */
  async read(): Promise<string | null> {
    await this.queue;
    if (!(await this.isEnabled()) || this.cleanupPending) return null;
    return getSecureItem('biometricToken');
  }

  /** Resolves to false when nothing was stored: the session changed while the write was queued, or no SecureStore. */
  save(token: string, isCurrent: () => boolean): Promise<boolean> {
    return this.enqueue(async () => {
      if (!isCurrent() || !(await isSecureStorageAvailable())) return false;
      try {
        await setSecureItem('biometricToken', token);
        await setSecureItem('biometricEnabled', '1');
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
      if (await isSecureStorageAvailable()) await this.deleteAll();
    });
  }

  /** Startup cleanup of a token whose marker is gone. Checked in the queue, so it never races a new save. */
  removeOrphan(): Promise<void> {
    return this.enqueue(async () => {
      if (await this.isEnabled()) return;
      await Promise.all([removeSecureItem('biometricToken'), removeSecureItem('legacyToken')]);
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
      removeSecureItem('biometricEnabled'),
      removeSecureItem('biometricToken'),
      removeSecureItem('legacyToken'),
    ]);
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    this.cleanupPending = failure !== undefined;
    if (failure) throw failure.reason;
  }
}