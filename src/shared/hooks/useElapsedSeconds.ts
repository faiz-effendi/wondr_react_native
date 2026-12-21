import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Whole seconds from `startAt` to `endAt`, or to now while `active`. Re-synced when the app returns to the foreground. */
export default function useElapsedSeconds(startAt: number | null, endAt: number | null, active: boolean): number {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!active) return undefined;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active') tick();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [active]);

  return startAt === null ? 0 : Math.max(0, Math.floor(((endAt ?? now) - startAt) / 1000));
}
