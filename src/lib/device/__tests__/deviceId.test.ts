import { beforeEach, describe, expect, it, jest } from '@jest/globals';

// Stands in for the device: it survives the module reset that simulates an app restart.
const mockVault = new Map<string, string>();
let mockUuid = 0;

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockVault.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mockVault.set(key, value); },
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
});
