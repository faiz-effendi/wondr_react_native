import { requestForegroundPermissionsAsync } from 'expo-location';
import { requestMicPermission } from './micPermission';

/**
 * Asks for the microphone, then for location: Android shows one permission dialog at a time. Refusing is fine here:
 * the swipe to call asks for the microphone again, and without location the call just does not share it.
 */
export async function requestCallPermissions(): Promise<void> {
  await requestMicPermission().catch(() => null);
  await requestForegroundPermissionsAsync().catch(() => null);
}
