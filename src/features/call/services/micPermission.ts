import { PermissionsAndroid, Platform } from 'react-native';

/** 'blocked': Android no longer shows its dialog, so only the phone settings can still allow it. */
export type MicPermission = 'granted' | 'denied' | 'blocked';

/** Android needs a runtime RECORD_AUDIO grant; iOS prompts on the first getUserMedia call. */
export async function requestMicPermission(): Promise<MicPermission> {
  if (Platform.OS !== 'android') return 'granted';

  const { PERMISSIONS, RESULTS } = PermissionsAndroid;
  if (await PermissionsAndroid.check(PERMISSIONS.RECORD_AUDIO)) return 'granted';

  // Without React Native's own explanation dialog: its "no" button opens the Android dialog too.
  const result = await PermissionsAndroid.request(PERMISSIONS.RECORD_AUDIO);
  if (result === RESULTS.GRANTED) return 'granted';
  return result === RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
}
