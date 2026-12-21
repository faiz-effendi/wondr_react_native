import { describe, expect, it } from '@jest/globals';
import { formatDate, formatDuration, formatRupiah } from '../format';

describe('formatDate', () => {
  it('formats in WIB with a dot between hours and minutes', () => {
    expect(formatDate('2026-12-10T07:05:00Z')).toBe('10 Des 2026, 14.05 WIB');
  });
  it('returns a dash for an invalid date', () => {
    expect(formatDate('not a date')).toBe('—');
  });
});

describe('formatDuration', () => {
  it('pads minutes and seconds', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3600)).toBe('60:00');
  });
});

describe('formatRupiah', () => {
  it('groups thousands and drops the sign', () => {
    expect(formatRupiah(12450000)).toBe('Rp12.450.000');
    expect(formatRupiah(-3962)).toBe('Rp3.962');
  });
});
