import * as Location from 'expo-location';
import type { Coordinates } from './branches';

/** Where the user is now. Rejects without permission, or when location is off. Do not store or log the result. */
export async function findUserLocation(recentMs: number): Promise<Coordinates> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new Error('No location permission');
  const { coords: { latitude, longitude } } = await Location.getLastKnownPositionAsync({ maxAge: recentMs })
    ?? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude, longitude };
}
