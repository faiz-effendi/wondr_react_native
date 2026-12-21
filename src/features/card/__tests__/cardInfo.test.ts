import { describe, expect, it } from '@jest/globals';
import { maskedCard } from '../cardInfo';

describe('maskedCard', () => {
  it('keeps the last four digits', () => {
    expect(maskedCard('5371081244552468')).toBe('•••• 2468');
  });
});
