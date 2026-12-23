import { beforeEach, describe, expect, it, jest } from '@jest/globals';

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
  it('creates the ID once and keeps it for the next app start', async () => {
    const first = startApp();
    const id = await first.getDeviceId();
    expect(id).toMatch(/^wondr-(android|ios)-uuid-1$/);
    await expect(first.getDeviceId()).resolves.toBe(id);
    expect([...mockVault]).toEqual([['wondr.deviceId', id]]);

    const second = startApp();
    await expect(second.getDeviceId()).resolves.toBe(id);
    expect(mockUuid).toBe(1);
  });

  it('uses the ID that is already on the device', async () => {
    mockVault.set('wondr.deviceId', 'wondr-android-stored');
    const { getDeviceId } = startApp();
    await expect(getDeviceId()).resolves.toBe('wondr-android-stored');
    expect(mockUuid).toBe(0);
  });

  it('creates one ID when two callers ask at the same time', async () => {
    const { getDeviceId } = startApp();
    const [first, second] = await Promise.all([getDeviceId(), getDeviceId()]);
    expect(second).toBe(first);
    expect(mockUuid).toBe(1);
  });

  it('tries again after a failure', async () => {
    const { getDeviceId } = startApp();
    mockWriteFails = true;
    await expect(getDeviceId()).rejects.toThrow('Keystore is locked');
    mockWriteFails = false;
    const id = await getDeviceId();
    expect([...mockVault]).toEqual([['wondr.deviceId', id]]);
  });
});
