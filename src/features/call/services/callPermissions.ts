import { requestForegroundPermissionsAsync } from 'expo-location';
import { requestNotificationPermission } from '@/lib/device/notifications';
import { requestMicPermission } from './micPermission';

/**
 * Asks for the microphone, then location, then notifications: Android shows one permission dialog at a time. Refusing is
 * fine here: the swipe to call asks for the microphone again, without location the call just does not share it, and
 * without notifications the report number is still on the call screen.
 */
export async function requestCallPermissions(): Promise<void> {
  await requestMicPermission().catch(() => null);
  await requestForegroundPermissionsAsync().catch(() => null);
  await requestNotificationPermission().catch(() => null);
}
