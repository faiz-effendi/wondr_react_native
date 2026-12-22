import { Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getForegroundPermissionsAsync } from 'expo-location';
import type { Coordinates } from '../branches';
import { userLocationOptions } from '../branchQueries';

/** Where the user is: null until it is found, and without permission. */
export default function useUserLocation() {
  const { data: position = null, refetch } = useQuery(userLocationOptions());

  /** For the location button: tries again, or opens the settings when Android no longer asks. */
  async function locate(): Promise<Coordinates | 'settings' | null> {
    try {
      const { granted, canAskAgain } = await getForegroundPermissionsAsync();
      if (!granted && !canAskAgain) {
        await Linking.openSettings();
        return 'settings';
      }
    } catch {
      return null;
    }
    const { data } = await refetch();
    return data ?? null;
  }

  return { position, locate };
}
