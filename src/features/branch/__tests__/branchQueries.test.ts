import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { branches } from '../branches';
import { branchListOptions, userLocationOptions } from '../branchQueries';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const permission = jest.mocked(Location.requestForegroundPermissionsAsync);
const lastKnown = jest.mocked(Location.getLastKnownPositionAsync);
const current = jest.mocked(Location.getCurrentPositionAsync);
let client = new QueryClient();

const allow = (granted: boolean) =>
  permission.mockResolvedValue({ granted, canAskAgain: true } as Location.LocationPermissionResponse);
const at = (latitude: number) => ({ coords: { latitude, longitude: 106.8, accuracy: 5 }, timestamp: 0 }) as Location.LocationObject;

/** Opens the map like the screen does, and closes it again. Returns the position at once and after loading. */
async function visit() {
  const observer = new QueryObserver(client, userLocationOptions());
  const close = observer.subscribe(() => undefined);
  const cached = observer.getCurrentResult().data;
  await jest.advanceTimersByTimeAsync(0);
  const loaded = observer.getCurrentResult().data;
  close();
  return { cached, loaded };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  allow(true);
  lastKnown.mockResolvedValue(null);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(() => {
  client.clear();
  jest.useRealTimers();
});

describe('branchListOptions', () => {
  test('keeps the branches after the map closes', async () => {
    // Arrange
    await client.fetchQuery(branchListOptions());

    // Act
    await jest.advanceTimersByTimeAsync(60 * 60_000);

    // Assert
    expect(client.getQueryData(branchListOptions().queryKey)).toEqual(branches);
  });
});

describe('userLocationOptions', () => {
  test('uses the GPS once a minute, and shows the old position meanwhile', async () => {
    // Arrange
    current.mockResolvedValue(at(-6.1));

    // Act & Assert
    expect(await visit()).toEqual({ cached: undefined, loaded: { latitude: -6.1, longitude: 106.8 } });

    // Arrange
    current.mockResolvedValue(at(-6.2));

    // Act & Assert
    expect((await visit()).loaded?.latitude).toBe(-6.1);
    expect(current).toHaveBeenCalledTimes(1);

    // Act
    await jest.advanceTimersByTimeAsync(61_000);
    const later = await visit();

    // Assert
    expect(later.cached?.latitude).toBe(-6.1);
    expect(later.loaded?.latitude).toBe(-6.2);
  });

  test('takes a recent position of the phone without starting the GPS', async () => {
    // Arrange
    lastKnown.mockResolvedValue(at(-6.3));

    // Act & Assert
    expect((await visit()).loaded?.latitude).toBe(-6.3);
    expect(current).not.toHaveBeenCalled();
  });

  test('asks again on the next visit after a refusal', async () => {
    // Arrange
    allow(false);

    // Act & Assert
    expect((await visit()).loaded).toBeUndefined();

    // Arrange
    allow(true);
    current.mockResolvedValue(at(-6.1));

    // Act & Assert
    expect((await visit()).loaded?.latitude).toBe(-6.1);
    expect(permission).toHaveBeenCalledTimes(2);
  });

  test('forgets the position 5 minutes after the map closes', async () => {
    // Arrange
    current.mockResolvedValue(at(-6.1));
    await visit();

    // Act
    await jest.advanceTimersByTimeAsync(5 * 60_000 + 1);

    // Assert
    expect(client.getQueryData(userLocationOptions().queryKey)).toBeUndefined();
  });
});
