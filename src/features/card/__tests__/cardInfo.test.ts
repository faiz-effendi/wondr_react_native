import { describe, expect, test } from '@jest/globals';
import { maskedCard } from '../cardInfo';

describe('maskedCard', () => {
  test('keeps the last four digits', () => {
    // Act & Assert
    expect(maskedCard('5371081244552468')).toBe('•••• 2468');
  });
});
