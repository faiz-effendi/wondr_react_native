import { beforeEach, describe, expect, jest, test } from '@jest/globals';

// Stands in for the phone: it survives the module reset that simulates an app restart.
const mockDisk = new Map<string, string>();
const mockPhone = { level: 3, readDelay: 0, readFails: false, writeFails: false, slowWrites: [] as number[], started: 0, done: 0 };
let mockLogins = 0;
let mockRefreshes = 0;
const mockSleep = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms); });

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  isAvailableAsync: async () => true,
  getItemAsync: async (key: string) => {
    const value = mockDisk.get(key) ?? null;
    if (key === 'wondr.auth') {
      await mockSleep(mockPhone.readDelay);
      if (mockPhone.readFails) throw new Error('Keystore is locked');
    }
    return value;
  },
  setItemAsync: async (key: string, value: string) => {
    if (key === 'wondr.auth') {
      mockPhone.started += 1;
      await mockSleep(mockPhone.slowWrites.shift() ?? 0);
      mockPhone.done += 1;
      if (mockPhone.writeFails) throw new Error('Keystore is locked');
    }
    mockDisk.set(key, value);
  },
  deleteItemAsync: async (key: string) => { mockDisk.delete(key); },
}));
jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: async () => mockPhone.level,
  authenticateAsync: async () => ({ success: true }),
}));
jest.mock('../api/customerAuthApi', () => {
  const session = () => {
    mockLogins += 1;
    return { accessToken: `access-${mockLogins}`, refreshToken: `refresh-${mockLogins}`, expiresAt: Date.now() + 900_000 };
  };
  return {
    loginCustomer: async () => session(),
    refreshCustomer: async () => { mockRefreshes += 1; return session(); },
    logoutCustomer: async () => undefined,
  };
});

const KEY = 'wondr.auth';
const credentials = { phone: '081200000000', password: 'fake-password' };
const savedAs = (biometricsEnabled: boolean) => JSON.stringify({ state: { biometricsEnabled }, version: 0 });

/** A new app start: new modules, the same phone. */
function startApp() {
  jest.resetModules();
  const { useAuthStore } = jest.requireActual<typeof import('../authStore')>('../authStore');
  const { CustomerAuth, customerAuth } = jest.requireActual<typeof import('../services/customerAuth')>('../services/customerAuth');
  return { auth: customerAuth, CustomerAuth, state: () => useAuthStore.getState().getAuth() };
}

/** Waits until every write that started has landed, and no new one starts. */
async function writesDone() {
  let seen = -1;
  while (seen !== mockPhone.started || mockPhone.done !== mockPhone.started) {
    seen = mockPhone.started;
    await mockSleep(40);
  }
}

/** A customer who signed in with the password and switched biometrics on. */
async function appWithBiometrics() {
  const app = startApp();
  await app.auth.initialize();
  await app.auth.signIn(credentials);
  await app.auth.enableBiometrics();
  await writesDone();
  return app;
}

beforeEach(async () => {
  await writesDone();
  mockDisk.clear();
  mockLogins = 0;
  mockRefreshes = 0;
  Object.assign(mockPhone, { level: 3, readDelay: 0, readFails: false, writeFails: false, slowWrites: [], started: 0, done: 0 });
});

describe('what persist saves', () => {
  test('is only the biometric preference, never a token or signedIn', async () => {
    // Act
    await appWithBiometrics();

    // Assert
    expect(mockDisk.get(KEY)).toBe(savedAs(true));
  });

  test('is not replaced by starting the app', async () => {
    // Arrange
    mockDisk.set(KEY, savedAs(true));

    // Act
    startApp();
    await writesDone();

    // Assert
    expect(mockDisk.get(KEY)).toBe(savedAs(true));
  });

  test('ends with the last value when an earlier write is slow', async () => {
    // Arrange
    const app = await appWithBiometrics();
    mockPhone.slowWrites = [40, 0];

    // Act
    await app.auth.signOut();
    await writesDone();

    // Assert
    expect(mockDisk.get(KEY)).toBe(savedAs(false));
  });
});

describe('after an app restart', () => {
  test('biometric sign-in is offered and works, but the session is gone', async () => {
    // Arrange
    await appWithBiometrics();
    const app = startApp();

    // Act
    await app.auth.initialize();

    // Assert
    expect(app.state()).toMatchObject({ signedIn: false, canEnableBiometrics: true, biometricsEnabled: true });

    // Act
    await app.auth.signInWithBiometrics();

    // Assert
    expect(app.state().signedIn).toBe(true);
  });

  test('biometrics stay on after Keluar', async () => {
    // Arrange
    const before = await appWithBiometrics();
    before.auth.lock();
    await writesDone();
    const app = startApp();

    // Act
    await app.auth.initialize();

    // Assert
    expect(app.state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
  });

  test('biometrics are off after Log out', async () => {
    // Arrange
    const before = await appWithBiometrics();
    await before.auth.signOut();
    await writesDone();
    const app = startApp();

    // Act
    await app.auth.initialize();

    // Assert
    expect(app.state().biometricsEnabled).toBe(false);
  });

  test('biometrics are off when the phone has no fingerprint any more', async () => {
    // Arrange
    await appWithBiometrics();
    mockPhone.level = 0;
    const app = startApp();

    // Act
    await app.auth.initialize();

    // Assert
    expect(app.state()).toMatchObject({ canEnableBiometrics: false, biometricsEnabled: false });
  });
});

describe('when something goes wrong', () => {
  test('a password sign-in is not overwritten by a slow hydration', async () => {
    // Arrange
    await appWithBiometrics();
    mockPhone.readDelay = 40;
    const app = startApp();
    const starting = app.auth.initialize();

    // Act
    await app.auth.signIn(credentials);
    await starting;
    await writesDone();

    // Assert
    expect(app.state()).toMatchObject({ signedIn: true, biometricsEnabled: false });
    expect(mockDisk.get(KEY)).toBe(savedAs(false));
  });

  test('a saved preference without a token is refused and switched off, without a request', async () => {
    // Arrange
    mockDisk.set(KEY, savedAs(true));
    const app = startApp();
    await app.auth.initialize();

    // Act & Assert
    await expect(app.auth.signInWithBiometrics()).rejects.toMatchObject({ status: 401 });
    await writesDone();
    expect(mockRefreshes).toBe(0);
    expect(app.state().biometricsEnabled).toBe(false);
    expect(mockDisk.get(KEY)).toBe(savedAs(false));
  });

  test.each(['readFails', 'writeFails'] as const)('the password sign-in still works when SecureStore %s', async failure => {
    // Arrange
    mockDisk.set(KEY, savedAs(true));
    mockPhone[failure] = true;
    const app = startApp();
    await app.auth.initialize();

    // Act
    await app.auth.signIn(credentials);

    // Assert
    expect(app.state().signedIn).toBe(true);
  });

  test('a new CustomerAuth ends the session and keeps the preference', async () => {
    // Arrange
    const app = await appWithBiometrics();

    // Act
    new app.CustomerAuth();
    await writesDone();

    // Assert
    expect(app.state()).toMatchObject({ signedIn: false, biometricsEnabled: true });
    expect(mockDisk.get(KEY)).toBe(savedAs(true));
  });
});
