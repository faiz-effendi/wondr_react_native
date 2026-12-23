import { Accuracy, getCurrentPositionAsync, getLastKnownPositionAsync } from 'expo-location';
import type { CallerLocation } from '../api/types';

const RECENT_MS = 60_000;

/**
 * Where the caller is now. Shows no dialog: it rejects without permission, or when location is off.
 * Do not store or log the result.
 */
export async function findCallerLocation(): Promise<CallerLocation> {
  const { coords: { latitude, longitude, accuracy }, timestamp } = await getLastKnownPositionAsync({ maxAge: RECENT_MS })
    ?? await getCurrentPositionAsync({ accuracy: Accuracy.Balanced, mayShowUserSettingsDialog: false });
  return { latitude, longitude, accuracy, capturedAt: new Date(timestamp).toISOString() };
}
