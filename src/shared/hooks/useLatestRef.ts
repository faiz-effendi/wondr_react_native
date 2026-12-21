import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

/** Holds the latest value for timers and listeners, without adding it to an effect's dependencies. */
export default function useLatestRef<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
