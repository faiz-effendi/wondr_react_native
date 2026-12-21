import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';
import useLatestRef from './useLatestRef';

/** Runs `handler` for the Android back button while `enabled`. The press is always consumed. */
export default function useAndroidBack(handler: () => void, enabled = true): void {
  const latest = useLatestRef(handler);

  useEffect(() => {
    if (Platform.OS !== 'android' || !enabled) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => subscription.remove();
  }, [enabled, latest]);
}
