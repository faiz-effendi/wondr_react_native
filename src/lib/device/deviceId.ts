import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const DEVICE_ID_KEY = 'wondr.deviceId';

let cached: string | null = null;

/** Stable per-install device ID. Part B (customer login) must send this same value as `device_id`. */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (stored) {
    cached = stored;
    return stored;
  }
  const created = `wondr-${Platform.OS}-${Crypto.randomUUID()}`;
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
  cached = created;
  return created;
}
