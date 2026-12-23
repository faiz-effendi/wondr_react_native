import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { getSecureItem, setSecureItem } from '@/lib/storage/secureStorage';

let deviceId: Promise<string> | null = null;

async function readOrCreate(): Promise<string> {
  const stored = await getSecureItem('deviceId');
  if (stored) return stored;
  const created = `wondr-${Platform.OS}-${Crypto.randomUUID()}`;
  await setSecureItem('deviceId', created);
  return created;
}

/**
 * Stable per-install device ID. Part B (customer login) must send this same value as `device_id`.
 * Callers at the same moment share one read, so a new install never gets two IDs. A failed read is tried again next time.
 */
export function getDeviceId(): Promise<string> {
  deviceId ??= readOrCreate().catch((err: unknown) => {
    deviceId = null;
    throw err;
  });
  return deviceId;
}
