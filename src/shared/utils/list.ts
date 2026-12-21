/** Items of `previous` then `incoming`; an incoming item replaces the previous item with the same key, in place. */
export function mergeByKey<T>(previous: T[], incoming: T[], getKey: (item: T) => string): T[] {
  const merged = new Map(previous.map(item => [getKey(item), item]));
  for (const item of incoming) merged.set(getKey(item), item);
  return [...merged.values()];
}
