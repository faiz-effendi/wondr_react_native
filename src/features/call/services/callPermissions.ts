import { requestForegroundPermissionsAsync } from 'expo-location';
import { requestMicPermission } from './micPermission';

/**
 * Asks for the microphone, then for location: Android shows one permission dialog at a time. Refusing is fine here:
 * "Telepon Sekarang" asks for the microphone again, and nothing in the call reads the location yet.
 */
export async function requestCallPermissions(): Promise<void> {
  await requestMicPermission().catch(() => null);
  await requestForegroundPermissionsAsync().catch(() => null);
}
