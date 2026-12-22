import * as SecureStore from 'expo-secure-store';

type SecureItem = 'deviceId' | 'activeCall' | 'biometricToken' | 'biometricEnabled' | 'legacyToken';

/** Everything the app keeps in SecureStore. Changing a key or its options loses the data already on the device. */
const items: Record<SecureItem, { key: string; options?: SecureStore.SecureStoreOptions }> = {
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
