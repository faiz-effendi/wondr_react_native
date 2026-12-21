import { useCallback, useEffect, useRef, useState } from 'react';
import { mergeByKey } from '../utils/list';
import useAbortableRequest from './useAbortableRequest';
import useLatestRef from './useLatestRef';

export interface Page<T> { items: T[]; page: number; pageSize: number; total: number }

export type ListState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: Page<T> }
  | { status: 'error'; error: unknown };

export type MoreState = { status: 'idle' | 'loading' } | { status: 'error'; error: unknown };

interface PaginatedListOptions<T> {
  fetchPage: (page: number, signal: AbortSignal) => Promise<Page<T>>;
  getKey: (item: T) => string;
  /** Return true when the error is handled (for example a 401): the list state then stays as it is. */
  onError?: (err: unknown) => boolean;
}

/** Pages 1, 2, … merged by key. Page 1 loads on mount. */
export default function usePaginatedList<T>(options: PaginatedListOptions<T>) {
  const latest = useLatestRef(options);
  const request = useAbortableRequest();
  const lastLoadedPage = useRef(0);
  const [list, setList] = useState<ListState<T>>({ status: 'loading' });
  const [more, setMore] = useState<MoreState>({ status: 'idle' });

  const load = useCallback(async (page: number) => {
    if (request.isActive() || page <= lastLoadedPage.current) return;
    const signal = request.next();
    if (page === 1) setList({ status: 'loading' });
    else setMore({ status: 'loading' });

    try {
      const data = await latest.current.fetchPage(page, signal);
      if (signal.aborted) return;
      lastLoadedPage.current = data.page;
      setList(previous => ({
        status: 'ready',
        data: { ...data, items: mergeByKey(previous.status === 'ready' ? previous.data.items : [], data.items, latest.current.getKey) },
      }));
      setMore({ status: 'idle' });
    } catch (error) {
      if (signal.aborted) return;
      if (latest.current.onError?.(error)) return;
      if (page === 1) setList({ status: 'error', error });
      else setMore({ status: 'error', error });
    } finally {
      request.done(signal);
    }
  }, [latest, request]);

  useEffect(() => {
    void load(1);
  }, [load]);

  const data = list.status === 'ready' ? list.data : null;
  const nextPage = data !== null && data.items.length > 0 && data.page * data.pageSize < data.total ? data.page + 1 : null;

  return { list, more, nextPage, load, abort: request.abort };
}
