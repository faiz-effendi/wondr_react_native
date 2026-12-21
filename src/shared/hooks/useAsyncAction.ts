import { useCallback, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';

export interface AsyncAction<E> {
  /** Runs `action` unless one is already running. Never rejects: a thrown error goes through `onError` into `error`. */
  run: (action: () => Promise<void>, onError: (err: unknown) => E | null) => Promise<void>;
  pending: boolean;
  /** True from the start of `run` until it settles. Read it in handlers that must ignore input meanwhile. */
  busy: RefObject<boolean>;
  error: E | null;
  setError: (error: E | null) => void;
}

/** One async action at a time, with pending and error state. */
export default function useAsyncAction<E = string>(): AsyncAction<E> {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<E | null>(null);

  const run = useCallback(async (action: () => Promise<void>, onError: (err: unknown) => E | null) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(onError(err));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, []);

  return useMemo(() => ({ run, pending, busy, error, setError }), [run, pending, error]);
}
