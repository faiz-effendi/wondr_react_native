import { PermissionsAndroid, Platform } from 'react-native';

/** Android needs a runtime RECORD_AUDIO grant; iOS prompts on the first getUserMedia call. */
export async function ensureMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(permission)) return true;

  const result = await PermissionsAndroid.request(permission, {
    title: 'Izin mikrofon',
    message: 'wondr membutuhkan akses mikrofon agar kamu bisa berbicara dengan Customer Service.',
    buttonPositive: 'Izinkan',
    buttonNegative: 'Tolak',
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}
