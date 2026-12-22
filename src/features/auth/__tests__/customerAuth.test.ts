import { beforeEach, describe, expect, it, jest } from '@jest/globals';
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
const MARKER_KEY = 'wondr.customer.biometricEnabled';
const LEGACY_KEY = 'wondr.customer.refresh';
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
  await auth.initialize();
}

beforeEach(() => {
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

describe('start', () => {
  it('begins signed out', () => {
    expect(state()).toMatchObject({ signedIn: false, canEnableBiometrics: false, biometricsEnabled: false });
  });

  it('reads the biometric marker without prompting', async () => {
    await restarted();
    expect(state()).toMatchObject({ signedIn: false, canEnableBiometrics: true, biometricsEnabled: true });
    expect(prompt).not.toHaveBeenCalled();
  });

  it('offers no biometrics on a device without strong biometrics', async () => {
    enrolledLevel.mockResolvedValue(LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK);
    await restarted();
    expect(state()).toMatchObject({ canEnableBiometrics: false, biometricsEnabled: false });
  });

  it('deletes a stored token whose marker is gone', async () => {
    mockVault.set(SESSION_KEY, 'refresh-orphan');
    await auth.initialize();
    await settle();
    expect(mockVault.has(SESSION_KEY)).toBe(false);
  });
});

describe('password sign-in', () => {
  it('opens the session', async () => {
    await signedIn();
    expect(state().signedIn).toBe(true);
    await expect(auth.getAccessToken()).resolves.toBe('access-1');
  });

  it('stays signed out when it is refused', async () => {
    login.mockRejectedValueOnce(unauthorized());
    await expect(auth.signIn(credentials)).rejects.toMatchObject({ status: 401 });
    expect(state().signedIn).toBe(false);
  });

  it('switches off the biometric sign-in of the previous session', async () => {
    await restarted();
    login.mockResolvedValueOnce(session('2'));
    await auth.signIn(credentials);
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });
});

describe('enabling biometrics', () => {
  it('prompts once and stores the refresh token', async () => {
    await signedIn({ biometrics: true });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(state().biometricsEnabled).toBe(true);
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
    expect(mockVault.get(MARKER_KEY)).toBe('1');
  });

  it('stores nothing when the prompt is cancelled', async () => {
    await signedIn();
    prompt.mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    await expect(auth.enableBiometrics()).rejects.toBeInstanceOf(BiometricVerificationError);
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });
});

describe('biometric sign-in', () => {
  beforeEach(restarted);

  it('opens the session and stores the rotated token with one prompt', async () => {
    refresh.mockResolvedValueOnce(session('2'));
    await auth.signInWithBiometrics();
    expect(refresh).toHaveBeenCalledWith('refresh-1');
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-2');
  });

  it('forgets a token the server refuses', async () => {
    refresh.mockRejectedValueOnce(unauthorized());
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });

  it('keeps the token when the prompt is cancelled', async () => {
    prompt.mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    await expect(auth.signInWithBiometrics()).rejects.toBeInstanceOf(BiometricVerificationError);
    expect(refresh).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
  });

  it('keeps the token when the device is offline', async () => {
    refresh.mockRejectedValueOnce(offline());
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 0 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
  });

  it('does not sign in after it was aborted, but keeps the rotated token', async () => {
    const controller = new AbortController();
    refresh.mockImplementationOnce(async () => {
      controller.abort();
      return session('2');
    });
    await expect(auth.signInWithBiometrics(controller.signal)).rejects.toMatchObject({ status: 401 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-2');
  });
});

describe('access token', () => {
  it('is reused while it is fresh', async () => {
    await signedIn();
    await auth.getAccessToken();
    await auth.getAccessToken();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('is refreshed once for simultaneous callers', async () => {
    await signedIn({ lifetimeMs: 10_000 });
    refresh.mockResolvedValueOnce(session('2'));
    await expect(Promise.all([auth.getAccessToken(), auth.getAccessToken()])).resolves.toEqual(['access-2', 'access-2']);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('is refreshed when the API rejected it, and the stored token follows without a prompt', async () => {
    await signedIn({ biometrics: true });
    refresh.mockResolvedValueOnce(session('2'));
    await expect(auth.getAccessToken('access-1')).resolves.toBe('access-2');
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-2');
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('closes the session when the refresh is refused', async () => {
    await signedIn({ biometrics: true });
    refresh.mockRejectedValueOnce(unauthorized());
    await expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });

  it('keeps the session when the refresh fails offline', async () => {
    await signedIn();
    refresh.mockRejectedValueOnce(offline());
    await expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 0 });
    expect(state().signedIn).toBe(true);
  });
});

describe('closing the session', () => {
  it('Keluar keeps biometric sign-in and does not revoke', async () => {
    await signedIn({ biometrics: true });
    auth.lock();
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    await settle();
    expect(revoke).not.toHaveBeenCalled();
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-1');
  });

  it('Keluar without biometrics revokes the refresh token', async () => {
    await signedIn();
    auth.lock();
    await settle();
    expect(state().signedIn).toBe(false);
    expect(revoke).toHaveBeenCalledWith('refresh-1');
  });

  it('Log out closes at once, clears the vault and revokes', async () => {
    await signedIn({ biometrics: true });
    const done = auth.signOut();
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    await done;
    await settle();
    expect(mockVault.size).toBe(0);
    expect(revoke).toHaveBeenCalledWith('refresh-1');
  });

  it('Log out still signs out when the vault cannot be cleared, and never uses the leftover token', async () => {
    await signedIn({ biometrics: true });
    deleteItem.mockRejectedValue(new Error('vault unavailable'));
    await expect(auth.signOut()).rejects.toThrow('vault unavailable');
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('retries a revocation that failed offline', async () => {
    jest.useFakeTimers();
    try {
      await signedIn();
      revoke.mockRejectedValueOnce(offline());
      auth.lock();
      await settle();
      expect(revoke).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(5_000);
      expect(revoke).toHaveBeenCalledTimes(2);
      await jest.advanceTimersByTimeAsync(600_000);
      expect(revoke).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('overlapping requests', () => {
  it('biometric sign-in after Keluar waits for a running refresh and uses its token', async () => {
    await signedIn({ biometrics: true });
    const rotation = delayed<CustomerSession>();
    refresh.mockReturnValueOnce(rotation.reply).mockResolvedValueOnce(session('3'));
    const refused = expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });
    auth.lock();
    const signIn = auth.signInWithBiometrics();
    await settle();
    expect(refresh).toHaveBeenCalledTimes(1);

    rotation.send(session('2'));
    await refused;
    await signIn;
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenLastCalledWith('refresh-2');
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: true });
    expect(mockVault.get(SESSION_KEY)).toBe('refresh-3');
  });

  it('Log out during a refresh revokes the new token and stores nothing', async () => {
    await signedIn({ biometrics: true });
    const rotation = delayed<CustomerSession>();
    refresh.mockReturnValueOnce(rotation.reply);
    const refused = expect(auth.getAccessToken('access-1')).rejects.toMatchObject({ status: 401 });
    await auth.signOut();
    rotation.send(session('2'));
    await refused;
    await settle();
    expect(revoke.mock.calls).toEqual([['refresh-2']]);
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });

  it('Log out while the token is being stored leaves nothing behind', async () => {
    await signedIn();
    const write = delayed<void>();
    jest.mocked(SecureStore.setItemAsync).mockImplementationOnce(async (key, value) => {
      await write.reply;
      mockVault.set(key, value);
    });
    const enabling = auth.enableBiometrics();
    await settle();
    const done = auth.signOut();
    write.send();
    await Promise.all([enabling, done]);
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });

  it('Keluar before the password sign-in is answered stays signed out', async () => {
    await auth.initialize();
    const reply = delayed<CustomerSession>();
    login.mockReturnValueOnce(reply.reply);
    const refused = expect(auth.signIn(credentials)).rejects.toMatchObject({ status: 401 });
    auth.lock();
    reply.send(session('1'));
    await refused;
    expect(state().signedIn).toBe(false);
  });

  it('Log out twice clears and revokes once', async () => {
    await signedIn({ biometrics: true });
    deleteItem.mockClear();
    await Promise.all([auth.signOut(), auth.signOut()]);
    await settle();
    expect(deleteItem.mock.calls.filter(([key]) => key === SESSION_KEY)).toHaveLength(1);
    expect(revoke).toHaveBeenCalledTimes(1);
  });
});

describe('what is kept on the device', () => {
  // An item is only found again with the key and keychainService it was stored with.
  const tokenOptions = { keychainService: 'wondr.customer.session', keychainAccessible: 1 };

  it('writes the token before the marker', async () => {
    await signedIn({ biometrics: true });
    const writes = jest.mocked(SecureStore.setItemAsync).mock.calls;
    expect(writes.map(([key]) => key)).toEqual([SESSION_KEY, MARKER_KEY]);
    expect(writes[0]?.[2]).toEqual(tokenOptions);
    expect(writes[1]?.[2]).toBeUndefined();
  });

  it('reads the token with the options it was written with', async () => {
    await restarted();
    refresh.mockResolvedValueOnce(session('2'));
    await auth.signInWithBiometrics();
    const reads = jest.mocked(SecureStore.getItemAsync).mock.calls;
    const optionsOf = (name: string) => reads.filter(([key]) => key === name).map(([, options]) => options);
    expect(optionsOf(SESSION_KEY)).toEqual([tokenOptions]);
    expect(new Set(optionsOf(MARKER_KEY))).toEqual(new Set([undefined]));
  });

  it('deletes every item with its own options', async () => {
    await signedIn({ biometrics: true });
    deleteItem.mockClear();
    await auth.signOut();
    const deleted = new Map(deleteItem.mock.calls.map(([key, options]) => [key, options]));
    expect(deleteItem).toHaveBeenCalledTimes(3);
    expect(deleted.get(SESSION_KEY)).toEqual(tokenOptions);
    expect(deleted.get(LEGACY_KEY)).toEqual({ keychainService: 'wondr.customer.biometric' });
    expect(deleted.has(MARKER_KEY)).toBe(true);
    expect(deleted.get(MARKER_KEY)).toBeUndefined();
  });
});

describe('failures', () => {
  it('a biometric marker without a token asks for the password, without a prompt', async () => {
    mockVault.set(MARKER_KEY, '1');
    await auth.initialize();
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(prompt).not.toHaveBeenCalled();
    expect(state().biometricsEnabled).toBe(false);
    expect(mockVault.size).toBe(0);
  });

  it('a token stored by an earlier version is deleted, never used', async () => {
    mockVault.set(LEGACY_KEY, 'refresh-old');
    mockVault.set(MARKER_KEY, '1');
    await auth.initialize();
    await expect(auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    expect(prompt).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(state()).toMatchObject({ signedIn: false, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });

  it('a token that cannot be stored completely is removed again', async () => {
    await signedIn();
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
      if (key === MARKER_KEY) throw new Error('vault full');
      mockVault.set(key, value);
    });
    await expect(auth.enableBiometrics()).rejects.toThrow('vault full');
    expect(state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(mockVault.size).toBe(0);
  });

  it('a revocation the server can never accept is not retried', async () => {
    jest.useFakeTimers();
    try {
      await signedIn();
      revoke.mockRejectedValueOnce(new ApiError(400, 'BAD_REQUEST', 'Refused'));
      auth.lock();
      await jest.advanceTimersByTimeAsync(600_000);
      auth.retryRevocations();
      await settle();
      expect(revoke).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('a revocation left from an offline logout is retried when the app returns', async () => {
    jest.useFakeTimers();
    try {
      await signedIn();
      revoke.mockRejectedValueOnce(offline());
      auth.lock();
      await settle();
      auth.retryRevocations();
      await jest.advanceTimersByTimeAsync(600_000);
      expect(revoke).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});
