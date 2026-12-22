import { describe, expect, it } from '@jest/globals';
import { branches } from '../branches';
import { distanceInKm, formatDistance, nearestFirst, searchBranches } from '../branchSearch';

const monas = { latitude: -6.1754, longitude: 106.8272 };
const ids = (results: ReturnType<typeof nearestFirst>) => results.map(({ branch }) => branch.id);

describe('branches', () => {
  it('has 8 branches with their own id', () => {
    expect(new Set(branches.map(({ id }) => id)).size).toBe(8);
  });

  it('keeps every branch in central Jakarta', () => {
    for (const branch of branches) expect(distanceInKm(monas, branch)).toBeLessThan(6);
  });

  it('has phone numbers that can be dialled', () => {
    for (const { phone } of branches) if (phone !== null) expect(phone).toMatch(/^021\d{7,8}$/);
  });
});

describe('distanceInKm', () => {
  it('measures a known distance', () => {
    // One degree of latitude is 111.2 km.
    expect(distanceInKm({ latitude: 0, longitude: 106 }, { latitude: 1, longitude: 106 })).toBeCloseTo(111.19, 1);
    expect(distanceInKm(monas, monas)).toBe(0);
  });
});

describe('formatDistance', () => {
  it.each([
    [0.004, '0 m'],
    [0.846, '850 m'],
    [0.996, '1,0 km'],
    [1.24, '1,2 km'],
    [24.6, '25 km'],
  ])('shows %p km as %p', (distance, text) => {
    expect(formatDistance(distance)).toBe(text);
  });
});

describe('nearestFirst', () => {
  it('sorts by distance from the user', () => {
    const results = nearestFirst(branches, monas);
    const distances = results.map(({ distanceKm }) => distanceKm ?? -1);
    expect(results[0]?.branch.id).toBe('gambir');
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(results).toHaveLength(8);
  });

  it('keeps the order and has no distances without a location', () => {
    const results = nearestFirst(branches, null);
    expect(ids(results)).toEqual(branches.map(({ id }) => id));
    expect(results.every(({ distanceKm }) => distanceKm === null)).toBe(true);
  });
});

describe('searchBranches', () => {
  const all = nearestFirst(branches, null);

  it('finds by name and by address, in any case', () => {
    expect(ids(searchBranches(all, 'cikini'))).toEqual(['cikini']);
    expect(ids(searchBranches(all, 'SUDIRMAN'))).toEqual(['jakarta-pusat']);
  });

  it('needs every word, in any order', () => {
    expect(ids(searchBranches(all, ' raya  kramat '))).toEqual(['kramat']);
    expect(searchBranches(all, 'kramat sudirman')).toEqual([]);
  });

  it('shows everything for an empty query', () => {
    expect(searchBranches(all, '  ')).toHaveLength(8);
  });
});
