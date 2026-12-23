import * as SecureStore from 'expo-secure-store';
import type { StateStorage } from 'zustand/middleware';

type SecureItem = 'auth' | 'deviceId' | 'activeCall' | 'biometricToken' | 'biometricEnabled' | 'legacyToken';

/** Everything the app keeps in SecureStore. Changing a key or its options loses the data already on the device. */
const items: Record<SecureItem, { key: string; options?: SecureStore.SecureStoreOptions }> = {
  /** JSON, written by the persist middleware of useAuthStore only. */
  auth: { key: 'wondr.auth' },
  deviceId: { key: 'wondr.deviceId' },
  /** JSON, see activeCallStore. */
  activeCall: { key: 'wondr.activeCall' },
  /** Refresh token for biometric sign-in. Use it through BiometricVault only. */
  biometricToken: {
    key: 'wondr.customer.session',
    options: {
      keychainService: 'wondr.customer.session',
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    },
  },
  /** "1" once the token was stored completely. A token without it is never used. */
  biometricEnabled: { key: 'wondr.customer.biometricEnabled' },
  /** Earlier versions kept the token here. Never read, only deleted together with the rest. */
  legacyToken: { key: 'wondr.customer.refresh', options: { keychainService: 'wondr.customer.biometric' } },
};

export const isSecureStorageAvailable = () => SecureStore.isAvailableAsync();

export const getSecureItem = (item: SecureItem) =>
  SecureStore.getItemAsync(items[item].key, items[item].options);

export const setSecureItem = (item: SecureItem, value: string) =>
  SecureStore.setItemAsync(items[item].key, value, items[item].options);

export const removeSecureItem = (item: SecureItem) =>
  SecureStore.deleteItemAsync(items[item].key, items[item].options);

/**
 * Lets the persist middleware of Zustand keep a store in one item. Writes run one after another, so the last state is
 * the one that stays. A failed write is ignored: the store in memory is still right.
 */
export function secureStateStorage(item: SecureItem): StateStorage {
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (write: () => Promise<void>) => {
    queue = queue.then(write).catch(() => undefined);
    return queue;
  };
  return {
    getItem: () => getSecureItem(item),
    setItem: (_name, value) => enqueue(() => setSecureItem(item, value)),
    removeItem: () => enqueue(() => removeSecureItem(item)),
  };
}
