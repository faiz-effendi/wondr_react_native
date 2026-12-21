import { describe, expect, it } from '@jest/globals';
import { mergeByKey } from '../list';

type Item = { id: string; v: number };
const key = (item: Item) => item.id;

describe('mergeByKey', () => {
  it('keeps order and appends new keys', () => {
    expect(mergeByKey([{ id: 'a', v: 1 }], [{ id: 'b', v: 2 }], key)).toEqual([{ id: 'a', v: 1 }, { id: 'b', v: 2 }]);
  });
  it('replaces a duplicate key at its old position', () => {
    const merged = mergeByKey([{ id: 'a', v: 1 }, { id: 'b', v: 2 }], [{ id: 'a', v: 9 }, { id: 'c', v: 3 }], key);
    expect(merged).toEqual([{ id: 'a', v: 9 }, { id: 'b', v: 2 }, { id: 'c', v: 3 }]);
  });
});
