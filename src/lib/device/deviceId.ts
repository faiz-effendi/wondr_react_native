import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { getSecureItem, setSecureItem } from '@/lib/storage/secureStorage';

let cached: string | null = null;

/** Stable per-install device ID. Part B (customer login) must send this same value as `device_id`. */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  const stored = await getSecureItem('deviceId');
  if (stored) {
    cached = stored;
    return stored;
  }
  const created = `wondr-${Platform.OS}-${Crypto.randomUUID()}`;
  await setSecureItem('deviceId', created);
  cached = created;
  return created;
}