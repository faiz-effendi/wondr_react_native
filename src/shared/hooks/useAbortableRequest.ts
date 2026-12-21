import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';

export interface AbortableRequest {
  /** Aborts the running request, if any, and returns the signal for a new one. */
  next: () => AbortSignal;
  /** Call in `finally`: the request of `signal` is over. Ignored when a newer request has started. */
  done: (signal: AbortSignal) => void;
  /** Aborts the running request, if any. */
  abort: () => void;
  /** A request started with `next()` has neither finished nor been aborted. */
  isActive: () => boolean;
}

/** One cancellable request of one kind. The running request is aborted on unmount. */
export default function useAbortableRequest(): AbortableRequest {
  const current = useRef<AbortController | null>(null);

  const abort = useCallback(() => {
    current.current?.abort();
    current.current = null;
  }, []);

  const next = useCallback(() => {
    abort();
    const controller = new AbortController();
    current.current = controller;
    return controller.signal;
  }, [abort]);

  const done = useCallback((signal: AbortSignal) => {
    if (current.current?.signal === signal) current.current = null;
  }, []);

  const isActive = useCallback(() => current.current !== null, []);

  // Layout effect, as the screens used: the abort runs before the navigator's effects on the next screen.
  useLayoutEffect(() => abort, [abort]);

  return useMemo(() => ({ next, done, abort, isActive }), [next, done, abort, isActive]);
}
