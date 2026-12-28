import { beforeEach, expect, jest, test } from '@jest/globals';
import { requestCallPermissions } from '../services/callPermissions';

const mockAsked: string[] = [];
let mockRefused = false;
const mockAsk = (what: string) => async () => {
  mockAsked.push(what);
  if (mockRefused) throw new Error(`No ${what}`);
};
jest.mock('../services/micPermission', () => ({ requestMicPermission: () => mockAsk('microphone')() }));
jest.mock('expo-location', () => ({ requestForegroundPermissionsAsync: () => mockAsk('location')() }));
jest.mock('@/lib/device/notifications', () => ({ requestNotificationPermission: () => mockAsk('notifications')() }));

beforeEach(() => {
  mockAsked.length = 0;
  mockRefused = false;
});

test('asks for the microphone, then location, then notifications', async () => {
  // Act
  await requestCallPermissions();

  // Assert
  expect(mockAsked).toEqual(['microphone', 'location', 'notifications']);
});

test('goes on with the next one when a request fails', async () => {
  // Arrange
  mockRefused = true;

  // Act & Assert
  await expect(requestCallPermissions()).resolves.toBeUndefined();
  expect(mockAsked).toEqual(['microphone', 'location', 'notifications']);
});
