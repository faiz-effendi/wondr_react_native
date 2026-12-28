import { beforeEach, describe, expect, jest, test } from '@jest/globals';

// Stands in for the device: it survives the module reset that simulates an app restart.
const mockVault = new Map<string, string>();
let mockUuid = 0;
let mockWriteFails = false;

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockVault.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    if (mockWriteFails) throw new Error('Keystore is locked');
    mockVault.set(key, value);
  },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${(mockUuid += 1)}` }));

/** The ID is cached in the module, so a new app start needs a new module. */
function startApp() {
  jest.resetModules();
  return jest.requireActual<typeof import('../deviceId')>('../deviceId');
}

beforeEach(() => {
  mockVault.clear();
  mockUuid = 0;
  mockWriteFails = false;
});

describe('getDeviceId', () => {
  test('creates the ID once and keeps it for the next app start', async () => {
    // Arrange
    const first = startApp();

    // Act
    const id = await first.getDeviceId();

    // Assert
    expect(id).toMatch(/^wondr-(android|ios)-uuid-1$/);
    await expect(first.getDeviceId()).resolves.toBe(id);
    expect([...mockVault]).toEqual([['wondr.deviceId', id]]);

    // Arrange
    const second = startApp();

    // Act & Assert
    await expect(second.getDeviceId()).resolves.toBe(id);
    expect(mockUuid).toBe(1);
  });

  test('uses the ID that is already on the device', async () => {
    // Arrange
    mockVault.set('wondr.deviceId', 'wondr-android-stored');
    const { getDeviceId } = startApp();

    // Act & Assert
    await expect(getDeviceId()).resolves.toBe('wondr-android-stored');
    expect(mockUuid).toBe(0);
  });

  test('creates one ID when two callers ask at the same time', async () => {
    // Arrange
    const { getDeviceId } = startApp();

    // Act
    const [first, second] = await Promise.all([getDeviceId(), getDeviceId()]);

    // Assert
    expect(second).toBe(first);
    expect(mockUuid).toBe(1);
  });

  test('tries again after a failure', async () => {
    // Arrange
    const { getDeviceId } = startApp();
    mockWriteFails = true;

    // Act & Assert
    await expect(getDeviceId()).rejects.toThrow('Keystore is locked');

    // Act
    mockWriteFails = false;
    const id = await getDeviceId();

    // Assert
    expect([...mockVault]).toEqual([['wondr.deviceId', id]]);
  });
});
