import { useCallback, useState } from 'react';
import useTimeout from './useTimeout';

/** `active` is true for `seconds` after `start(seconds)`, for example after an HTTP 429. */
export default function useCooldown(): { active: boolean; start: (seconds: number) => void } {
  const [active, setActive] = useState(false);
  const timeout = useTimeout();

  const start = useCallback((seconds: number) => {
    setActive(true);
    timeout.set(() => setActive(false), seconds * 1000);
  }, [timeout]);

  return { active, start };
}
