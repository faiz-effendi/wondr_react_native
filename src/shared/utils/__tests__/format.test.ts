import { describe, expect, test } from '@jest/globals';
import { formatDate, formatDuration, formatRupiah } from '../format';

describe('formatDate', () => {
  test('formats in WIB with a dot between hours and minutes', () => {
    // Act & Assert
    expect(formatDate('2026-12-10T07:05:00Z')).toBe('10 Des 2026, 14.05 WIB');
  });

  test('returns a dash for an invalid date', () => {
    // Act & Assert
    expect(formatDate('not a date')).toBe('—');
  });
});

describe('formatDuration', () => {
  test('pads minutes and seconds', () => {
    // Act & Assert
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3600)).toBe('60:00');
  });
});

describe('formatRupiah', () => {
  test('groups thousands and drops the sign', () => {
    // Act & Assert
    expect(formatRupiah(12450000)).toBe('Rp12.450.000');
    expect(formatRupiah(-3962)).toBe('Rp3.962');
  });
});
