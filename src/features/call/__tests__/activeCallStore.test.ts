import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { clearActiveCall, loadActiveCall, saveActiveCall } from '../services/activeCallStore';

const mockVault = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockVault.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mockVault.set(key, value); },
  deleteItemAsync: async (key: string) => { mockVault.delete(key); },
}));

const KEY = 'wondr.activeCall';
const call = { uuid: 'call-1', callToken: 'fake-call-token', expiresAt: '2030-01-01T00:00:00.000Z' };

beforeEach(() => mockVault.clear());

describe('activeCallStore', () => {
  it('returns the call it saved', async () => {
    await saveActiveCall(call);
    expect([...mockVault.keys()]).toEqual([KEY]);
    await expect(loadActiveCall()).resolves.toEqual(call);
  });

  it('forgets the call when it is cleared', async () => {
    await saveActiveCall(call);
    await clearActiveCall();
    expect(mockVault.size).toBe(0);
    await expect(loadActiveCall()).resolves.toBeNull();
  });

  it.each([
    ['broken JSON', '{"uuid":'],
    ['a missing field', JSON.stringify({ uuid: 'call-1', callToken: 'fake-call-token' })],
    ['a value that is not an object', 'null'],
  ])('ignores %s', async (_name, stored) => {
    mockVault.set(KEY, stored);
    await expect(loadActiveCall()).resolves.toBeNull();
  });
});
