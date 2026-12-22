import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import * as Location from 'expo-location';
import useLatestRef from '@/shared/hooks/useLatestRef';
import type { Coordinates } from '../branches';

/** An older position than this is not where the user is now. */
const LAST_KNOWN_MS = 10 * 60_000;

/**
 * Where the user is. Asks for permission when the screen opens; without it `position` stays null.
 * The position is only kept in memory while the screen is open. Do not store or log it.
 */
export default function useUserLocation(onFirstPosition: (position: Coordinates) => void) {
  const [position, setPosition] = useState<Coordinates | null>(null);
  const onFirst = useLatestRef(onFirstPosition);

  /** Null when the permission or the position is missing. */
  async function find(onFound: (found: Coordinates) => void): Promise<Coordinates | null> {
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return null;
      const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MS });
      if (lastKnown) onFound(lastKnown.coords);
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      onFound(coords);
      return coords;
    } catch {
      // Location is off, or there is no signal.
      return null;
    }
  }

  useEffect(() => {
    let open = true;
    let first = true;
    void find(found => {
      if (!open) return;
      setPosition(found);
      if (first) onFirst.current(found);
      first = false;
    });
    return () => { open = false; };
  }, [onFirst]);

  /** For the location button: tries again, or opens the settings when Android no longer asks. */
  async function locate(): Promise<Coordinates | 'settings' | null> {
    try {
      const { granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
      if (!granted && !canAskAgain) {
        await Linking.openSettings();
        return 'settings';
      }
    } catch {
      return null;
    }
    return find(setPosition);
  }

  return { position, locate };
}
