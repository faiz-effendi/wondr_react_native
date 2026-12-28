import { beforeEach, describe, expect, jest, test } from '@jest/globals';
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
  test('returns the call it saved', async () => {
    // Act
    await saveActiveCall(call);

    // Assert
    expect([...mockVault.keys()]).toEqual([KEY]);
    await expect(loadActiveCall()).resolves.toEqual(call);
  });

  test('forgets the call when it is cleared', async () => {
    // Arrange
    await saveActiveCall(call);

    // Act
    await clearActiveCall();

    // Assert
    expect(mockVault.size).toBe(0);
    await expect(loadActiveCall()).resolves.toBeNull();
  });

  test.each([
    ['broken JSON', '{"uuid":'],
    ['a missing field', JSON.stringify({ uuid: 'call-1', callToken: 'fake-call-token' })],
    ['a value that is not an object', 'null'],
  ])('ignores %s', async (_name, stored) => {
    // Arrange
    mockVault.set(KEY, stored);

    // Act & Assert
    await expect(loadActiveCall()).resolves.toBeNull();
  });
});
