import { beforeEach, expect, it, jest } from '@jest/globals';
import * as Location from 'expo-location';
import { findCallerLocation } from '../services/callerLocation';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const lastKnown = jest.mocked(Location.getLastKnownPositionAsync);
const current = jest.mocked(Location.getCurrentPositionAsync);
const at = (latitude: number, accuracy: number | null) =>
  ({ coords: { latitude, longitude: 106.8, accuracy }, timestamp: Date.UTC(2026, 0, 1) }) as Location.LocationObject;

beforeEach(() => {
  jest.resetAllMocks();
});

it('uses a recent position, in the shape the server accepts', async () => {
  lastKnown.mockResolvedValue(at(-6.2, 12.5));
  await expect(findCallerLocation()).resolves.toEqual({
    latitude: -6.2, longitude: 106.8, accuracy: 12.5, capturedAt: '2026-01-01T00:00:00.000Z',
  });
  expect(current).not.toHaveBeenCalled();
});

it('otherwise looks for the current one, without a dialog to turn location on', async () => {
  lastKnown.mockResolvedValue(null);
  current.mockResolvedValue(at(-6.3, null));
  await expect(findCallerLocation()).resolves.toMatchObject({ latitude: -6.3, accuracy: null });
  expect(current).toHaveBeenCalledWith(expect.objectContaining({ mayShowUserSettingsDialog: false }));
});

it('rejects without permission', async () => {
  lastKnown.mockRejectedValue(new Error('Not authorized'));
  await expect(findCallerLocation()).rejects.toThrow();
});
