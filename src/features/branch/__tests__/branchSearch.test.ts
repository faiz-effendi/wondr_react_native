import { describe, expect, test } from '@jest/globals';
import { branches } from '../branches';
import { distanceInKm, formatDistance, nearestFirst, searchBranches } from '../branchSearch';

const monas = { latitude: -6.1754, longitude: 106.8272 };
const ids = (results: ReturnType<typeof nearestFirst>) => results.map(({ branch }) => branch.id);

describe('branches', () => {
  test('has 8 branches with their own id', () => {
    // Act & Assert
    expect(new Set(branches.map(({ id }) => id)).size).toBe(8);
  });

  test('keeps every branch in central Jakarta', () => {
    // Act & Assert
    for (const branch of branches) expect(distanceInKm(monas, branch)).toBeLessThan(6);
  });

  test('has phone numbers that can be dialled', () => {
    // Act & Assert
    for (const { phone } of branches) if (phone !== null) expect(phone).toMatch(/^021\d{7,8}$/);
  });
});

describe('distanceInKm', () => {
  test('measures a known distance', () => {
    // Act & Assert
    // One degree of latitude is 111.2 km.
    expect(distanceInKm({ latitude: 0, longitude: 106 }, { latitude: 1, longitude: 106 })).toBeCloseTo(111.19, 1);
    expect(distanceInKm(monas, monas)).toBe(0);
  });
});

describe('formatDistance', () => {
  test.each([
    [0.004, '0 m'],
    [0.846, '850 m'],
    [0.996, '1,0 km'],
    [1.24, '1,2 km'],
    [24.6, '25 km'],
  ])('shows %p km as %p', (distance, text) => {
    // Act & Assert
    expect(formatDistance(distance)).toBe(text);
  });
});

describe('nearestFirst', () => {
  test('sorts by distance from the user', () => {
    // Act
    const results = nearestFirst(branches, monas);
    const distances = results.map(({ distanceKm }) => distanceKm ?? -1);

    // Assert
    expect(results[0]?.branch.id).toBe('gambir');
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(results).toHaveLength(8);
  });

  test('keeps the order and has no distances without a location', () => {
    // Act
    const results = nearestFirst(branches, null);

    // Assert
    expect(ids(results)).toEqual(branches.map(({ id }) => id));
    expect(results.every(({ distanceKm }) => distanceKm === null)).toBe(true);
  });
});

describe('searchBranches', () => {
  const all = nearestFirst(branches, null);

  test('finds by name and by address, in any case', () => {
    // Act & Assert
    expect(ids(searchBranches(all, 'cikini'))).toEqual(['cikini']);
    expect(ids(searchBranches(all, 'SUDIRMAN'))).toEqual(['jakarta-pusat']);
  });

  test('needs every word, in any order', () => {
    // Act & Assert
    expect(ids(searchBranches(all, ' raya  kramat '))).toEqual(['kramat']);
    expect(searchBranches(all, 'kramat sudirman')).toEqual([]);
  });

  test('shows everything for an empty query', () => {
    // Act & Assert
    expect(searchBranches(all, '  ')).toHaveLength(8);
  });
});
