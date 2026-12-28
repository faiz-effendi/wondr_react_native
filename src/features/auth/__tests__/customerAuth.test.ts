import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { ApiError } from '@/lib/http/httpClient';
import { loginCustomer, logoutCustomer, refreshCustomer } from '../api/customerAuthApi';
import type { CustomerSession } from '../api/customerAuthApi';
import { useAuthStore } from '../authStore';
import { BiometricVerificationError } from '../services/biometricVault';
import { CustomerAuth } from '../services/customerAuth';

// No network, no device: an in-memory vault, a scripted fingerprint prompt and fake tokens.
const mockVault = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  isAvailableAsync: jest.fn(),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));
jest.mock('../api/customerAuthApi', () => ({
  loginCustomer: jest.fn(),
  refreshCustomer: jest.fn(),
  logoutCustomer: jest.fn(),
}));

const SESSION_KEY = 'wondr.customer.session';
const AUTH_KEY = 'wondr.auth';
const MARKER_KEY = 'wondr.customer.biometricEnabled';
const LEGACY_KEY = 'wondr.customer.refresh';
const savedPreference = JSON.stringify({ state: { biometricsEnabled: true }, version: 0 });
const credentials = { phone: '081200000000', password: 'fake-password' };

const login = jest.mocked(loginCustomer);
const refresh = jest.mocked(refreshCustomer);
const revoke = jest.mocked(logoutCustomer);
const prompt = jest.mocked(LocalAuthentication.authenticateAsync);
const enrolledLevel = jest.mocked(LocalAuthentication.getEnrolledLevelAsync);
const deleteItem = jest.mocked(SecureStore.deleteItemAsync);

const offline = () => new ApiError(0, 'NETWORK_ERROR', 'Network request failed');
const unauthorized = () => new ApiError(401, 'UNAUTHORIZED', 'Refused');

function session(name: string, lifetimeMs = 900_000): CustomerSession {
  return { accessToken: `access-${name}`, refreshToken: `refresh-${name}`, expiresAt: Date.now() + lifetimeMs };
}

/** Lets queued promise callbacks run (vault writes and revocations happen in the background). */
async function settle(): Promise<void> {
  for (let i = 0; i < 30; i += 1) await Promise.resolve();
}

/** A reply that arrives when the test sends it, so another action can run in between. */
function delayed<T>() {
  let send: (value: T) => void = () => undefined;
  const reply = new Promise<T>(resolve => { send = resolve; });
  return { reply, send: (value: T) => send(value) };
}

const createAuth = () => new CustomerAuth();
let auth = createAuth();
const state = () => useAuthStore.getState().getAuth();
/** Items of the biometric sign-in. The preference stays in SecureStore, see authStorePersist.test.ts. */
const vaultSize = () => [...mockVault.keys()].filter(key => key !== AUTH_KEY).length;

async function signedIn({ biometrics = false, lifetimeMs = 900_000 } = {}): Promise<void> {
  await auth.initialize();
  login.mockResolvedValueOnce(session('1', lifetimeMs));
  await auth.signIn(credentials);
  if (biometrics) await auth.enableBiometrics();
}

/** A later app start on a device where biometric sign-in was set up. */
async function restarted(): Promise<void> {
  mockVault.set(SESSION_KEY, 'refresh-1');
  mockVault.set(MARKER_KEY, '1');
  mockVault.set(AUTH_KEY, savedPreference);
  await auth.initialize();
}

beforeEach(async () => {
  // A new app start: the store begins with its initial state, and no write of the previous test is left.
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  await settle();
  jest.resetAllMocks();
  mockVault.clear();
  jest.mocked(SecureStore.isAvailableAsync).mockResolvedValue(true);
  jest.mocked(SecureStore.getItemAsync).mockImplementation(async key => mockVault.get(key) ?? null);
  jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => { mockVault.set(key, value); });
  deleteItem.mockImplementation(async key => { mockVault.delete(key); });
  enrolledLevel.mockResolvedValue(LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG);
  prompt.mockResolvedValue({ success: true });
  revoke.mockResolvedValue(undefined);
  auth = createAuth();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('start', () => {
  test('begins signed out', () => {
    // Act & Assert
    expect(state()).toMatchObject({ signedIn: false, canEnableBiometrics: false, biometricsEnabled: false });
  });

  test('offers the biometric sign-in that was set up earlier, without prompting', async () => {
    // Act
    await restarted();

    // Assert
    expect(state()).toMatchObject({ signedIn: false, canEnableBiometrics: true, biometricsEnabled: true });
    expect(prompt).not.toHaveBeenCalled();
  });

  test('offers no biometrics on a device without strong biometrics', async () => {
    // Arrange
    enrolledLevel.mockResolvedValue(LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK);

    // Act
    await restarted();

    // Assert
    expect(state()).toMatchObject({ canEnableBiometrics: false, biometricsEnabled: false });
  });

  test('deletes a stored token whose marker is gone', async () => {
    // Arrange
    mockVault.set(SESSION_KEY, 'refresh-orphan');

    // Act
    await auth.initialize();
    await settle();

    // Assert
    expect(mockVault.has(SESSION_KEY)).toBe(false);
  });
});

describe('password sign-in', () => {
  test('opens the session', async () => {
    // Act
    await signedIn();

    // Assert
    expect(state().signedIn).toBe(true);
    await expect(auth.getAccessToken()).resolves.toBe('access-1');
  });

  test('stays signed out when it is refused', async () => {
    // Arrange
    login.mockRejectedValueOnce(unauthorized());

    // Act & Assert
    await expect(auth.signIn(credentials)).rejects.toMatchObject({ status: 401 });
    expect(state().signedIn).toBe(false);
  });

  test('switches off the biometric sign-in of the previous session', async () => {
    // Arrange
    await restarted();
    login.mockResolvedValueOnce(session('2'));

    // Act
    await auth.signIn(credentials);

    // Assert
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });
});

describe('enabling biometrics', () => {
  test('prompts once and stores the refresh token', async () => {
    // Act
    await signedIn({ biometrics: true });

    // Assert
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(state().biometricsEnabled).toBe(true);
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
    expect(mockVault.get(MARKER_KEY)).toBe('1');
  });

  test('stores nothing when the prompt is cancelled', async () => {
    // Arrange
    await signedIn();
    prompt.mockResolvedValueOnce({ success: false, error: 'user_cancel' });

    // Act & Assert
    await expect(auth.enableBiometrics()).rejects.toBeInstanceOf(BiometricVerificationError);
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });
});

describe('biometric sign-in', () => {
  beforeEach(restarted);

  test('opens the session and stores the rotated token with one prompt', async () => {
    // Arrange
    refresh.mockResolvedValueOnce(session('2'));

    // Act
    await auth.signInWithBiometrics();

    // Assert
    expect(refresh).toHaveBeenCalledWith('refresh-1');
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-2');
  });

  test('forgets a token the server refuses', async () => {
    // Arrange
    refresh.mockRejectedValueOnce(unauthorized());

    // Act & Assert
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });

  test('keeps the token when the prompt is cancelled', async () => {
    // Arrange
    prompt.mockResolvedValueOnce({ success: false, error: 'user_cancel' });

    // Act & Assert
    await expect(auth.signInWithBiometrics()).rejects.toBeInstanceOf(BiometricVerificationError);
    expect(refresh).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
  });

  test('keeps the token when the device is offline', async () => {
    // Arrange
    refresh.mockRejectedValueOnce(offline());

    // Act & Assert
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 0 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
  });

  test('does not sign in after it was aborted, but keeps the rotated token', async () => {
    // Arrange
    const controller = new AbortController();
    refresh.mockImplementationOnce(async () => {
      controller.abort();
      return session('2');
    });

    // Act & Assert
    await expect(auth.signInWithBiometrics(controller.signal)).rejects.toMatchObject({ status: 401 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-2');
  });
});

describe('access token', () => {
  test('is reused while it is fresh', async () => {
    // Arrange
    await signedIn();
    await auth.getAccessToken();

    // Act
    await auth.getAccessToken();

    // Assert
    expect(refresh).not.toHaveBeenCalled();
  });

  test('is refreshed once for simultaneous callers', async () => {
    // Arrange
    await signedIn({ lifetimeMs: 10_000 });
    refresh.mockResolvedValueOnce(session('2'));

    // Act & Assert
    await expect(Promise.all([auth.getAccessToken(), auth.getAccessToken()])).resolves.toEqual(['access-2', 'access-2']);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test('is refreshed when the API rejected it, and the stored token follows without a prompt', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    refresh.mockResolvedValueOnce(session('2'));

    // Act & Assert
    await expect(auth.getAccessToken('access-1')).resolves.toBe('access-2');
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-2');
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  test('closes the session when the refresh is refused', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    refresh.mockRejectedValueOnce(unauthorized());

    // Act & Assert
    await expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });

  test('keeps the session when the refresh fails offline', async () => {
    // Arrange
    await signedIn();
    refresh.mockRejectedValueOnce(offline());

    // Act & Assert
    await expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 0 });
    expect(state().signedIn).toBe(true);
  });
});

describe('closing the session', () => {
  test('Keluar keeps biometric sign-in and does not revoke', async () => {
    // Arrange
    await signedIn({ biometrics: true });

    // Act
    auth.lock();

    // Assert
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });

    // Act
    await settle();

    // Assert
    expect(revoke).not.toHaveBeenCalled();
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
  });

  test('Keluar without biometrics revokes the refresh token', async () => {
    // Arrange
    await signedIn();

    // Act
    auth.lock();
    await settle();

    // Assert
    expect(state().signedIn).toBe(false);
    expect(revoke).toHaveBeenCalledWith('refresh-1');
  });

  test('Log out closes at once, clears the vault and revokes', async () => {
    // Arrange
    await signedIn({ biometrics: true });

    // Act
    const done = auth.signOut();

    // Assert
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });

    // Act
    await done;
    await settle();

    // Assert
    expect(vaultSize()).toBe(0);
    expect(revoke).toHaveBeenCalledWith('refresh-1');
  });

  test('Log out still signs out when the vault cannot be cleared, and never uses the leftover token', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    deleteItem.mockRejectedValue(new Error('vault unavailable'));

    // Act & Assert
    await expect(auth.signOut()).rejects.toThrow('vault unavailable');
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(refresh).not.toHaveBeenCalled();
  });

  test('retries a revocation that failed offline', async () => {
    // Arrange
    jest.useFakeTimers();
    await signedIn();
    revoke.mockRejectedValueOnce(offline());
    auth.lock();
    await settle();
    expect(revoke).toHaveBeenCalledTimes(1);

    // Act
    await jest.advanceTimersByTimeAsync(5_000);

    // Assert
    expect(revoke).toHaveBeenCalledTimes(2);

    // Act
    await jest.advanceTimersByTimeAsync(600_000);

    // Assert
    expect(revoke).toHaveBeenCalledTimes(2);
  });
});

describe('overlapping requests', () => {
  test('biometric sign-in after Keluar waits for a running refresh and uses its token', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    const rotation = delayed<CustomerSession>();
    refresh.mockReturnValueOnce(rotation.reply).mockResolvedValueOnce(session('3'));
    const refused = expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });
    auth.lock();

    // Act
    const signIn = auth.signInWithBiometrics();
    await settle();

    // Assert
    expect(refresh).toHaveBeenCalledTimes(1);

    // Act
    rotation.send(session('2'));
    await refused;
    await signIn;

    // Assert
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenLastCalledWith('refresh-2');
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-3');
  });

  test('Log out during a refresh revokes the new token and stores nothing', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    const rotation = delayed<CustomerSession>();
    refresh.mockReturnValueOnce(rotation.reply);
    const refused = expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });

    // Act
    await auth.signOut();
    rotation.send(session('2'));
    await refused;
    await settle();

    // Assert
    expect(revoke.mock.calls).toEqual([['refresh-2']]);
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });

  test('Log out while the token is being stored leaves nothing behind', async () => {
    // Arrange
    await signedIn();
    const write = delayed<void>();
    jest.mocked(SecureStore.setItemAsync).mockImplementationOnce(async (key, value) => {
      await write.reply;
      mockVault.set(key, value);
    });
    const enabling = auth.enableBiometrics();
    await settle();

    // Act
    const done = auth.signOut();
    write.send();
    await Promise.all([enabling, done]);

    // Assert
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });

  test('Keluar before the password sign-in is answered stays signed out', async () => {
    // Arrange
    await auth.initialize();
    const reply = delayed<CustomerSession>();
    login.mockReturnValueOnce(reply.reply);
    const refused = expect(auth.signIn(credentials)).rejects.toMatchObject({ status: 401 });

    // Act
    auth.lock();
    reply.send(session('1'));
    await refused;

    // Assert
    expect(state().signedIn).toBe(false);
  });

  test('Log out twice clears and revokes once', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    deleteItem.mockClear();

    // Act
    await Promise.all([auth.signOut(), auth.signOut()]);
    await settle();

    // Assert
    expect(deleteItem.mock.calls.filter(([key]) => key === SESSION_KEY)).toHaveLength(1);
    expect(revoke).toHaveBeenCalledTimes(1);
  });
});

describe('what is kept on the device', () => {
  // An item is only found again with the key and keychainService it was stored with.
  const tokenOptions = { keychainService: 'wondr.customer.session', keychainAccessible: 1 };

  test('writes the token before the marker', async () => {
    // Act
    await signedIn({ biometrics: true });
    const writes = jest.mocked(SecureStore.setItemAsync).mock.calls.filter(([key]) => key !== AUTH_KEY);

    // Assert
    expect(writes.map(([key]) => key)).toEqual([SESSION_KEY, MARKER_KEY]);
    expect(writes[0]?.[2]).toEqual(tokenOptions);
    expect(writes[1]?.[2]).toBeUndefined();
  });

  test('reads the token with the options it was written with', async () => {
    // Arrange
    await restarted();
    refresh.mockResolvedValueOnce(session('2'));

    // Act
    await auth.signInWithBiometrics();
    const reads = jest.mocked(SecureStore.getItemAsync).mock.calls;
    const optionsOf = (name: string) => reads.filter(([key]) => key === name).map(([, options]) => options);

    // Assert
    expect(optionsOf(SESSION_KEY)).toEqual([tokenOptions]);
    expect(new Set(optionsOf(MARKER_KEY))).toEqual(new Set([undefined]));
  });

  test('deletes every item with its own options', async () => {
    // Arrange
    await signedIn({ biometrics: true });
    deleteItem.mockClear();

    // Act
    await auth.signOut();
    const deleted = new Map(deleteItem.mock.calls.map(([key, options]) => [key, options]));

    // Assert
    expect(deleteItem).toHaveBeenCalledTimes(3);
    expect(deleted.get(SESSION_KEY)).toEqual(tokenOptions);
    expect(deleted.get(LEGACY_KEY)).toEqual({ keychainService: 'wondr.customer.biometric' });
    expect(deleted.has(MARKER_KEY)).toBe(true);
    expect(deleted.get(MARKER_KEY)).toBeUndefined();
  });
});

describe('failures', () => {
  test('a biometric marker without a token asks for the password, without a prompt', async () => {
    // Arrange
    mockVault.set(MARKER_KEY, '1');
    mockVault.set(AUTH_KEY, savedPreference);
    await auth.initialize();

    // Act & Assert
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(prompt).not.toHaveBeenCalled();
    expect(state().biometricsEnabled).toBe(false);
    expect(vaultSize()).toBe(0);
  });

  test('a token stored by an earlier version is deleted, never used', async () => {
    // Arrange
    mockVault.set(LEGACY_KEY, 'refresh-old');
    mockVault.set(MARKER_KEY, '1');
    mockVault.set(AUTH_KEY, savedPreference);
    await auth.initialize();

    // Act & Assert
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(prompt).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });

  test('a token that cannot be stored completely is removed again', async () => {
    // Arrange
    await signedIn();
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
      if (key === MARKER_KEY) throw new Error('vault full');
      mockVault.set(key, value);
    });

    // Act & Assert
    await expect(auth.enableBiometrics()).rejects.toThrow('vault full');
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(vaultSize()).toBe(0);
  });

  test('a revocation the server can never accept is not retried', async () => {
    // Arrange
    jest.useFakeTimers();
    await signedIn();
    revoke.mockRejectedValueOnce(new ApiError(400, 'BAD_REQUEST', 'Refused'));
    auth.lock();
    await jest.advanceTimersByTimeAsync(600_000);

    // Act
    auth.retryRevocations();
    await settle();

    // Assert
    expect(revoke).toHaveBeenCalledTimes(1);
  });

  test('a revocation left from an offline logout is retried when the app returns', async () => {
    // Arrange
    jest.useFakeTimers();
    await signedIn();
    revoke.mockRejectedValueOnce(offline());
    auth.lock();
    await settle();

    // Act
    auth.retryRevocations();
    await jest.advanceTimersByTimeAsync(600_000);

    // Assert
    expect(revoke).toHaveBeenCalledTimes(2);
  });
});
