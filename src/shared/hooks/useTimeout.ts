import { useCallback, useEffect, useMemo, useRef } from 'react';

export interface Timeout {
  /** Starts the timer, replacing one that is still pending. */
  set: (callback: () => void, ms: number) => void;
  clear: () => void;
}

/** One timer at a time, cleared automatically on unmount. */
export default function useTimeout(): Timeout {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const set = useCallback((callback: () => void, ms: number) => {
    clear();
    timer.current = setTimeout(() => {
      timer.current = null;
      callback();
    }, ms);
  }, [clear]);

  useEffect(() => clear, [clear]);

  return useMemo(() => ({ set, clear }), [set, clear]);
}
