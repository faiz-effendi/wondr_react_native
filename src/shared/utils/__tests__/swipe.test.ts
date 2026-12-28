import { describe, expect, test } from '@jest/globals';
import { finishesSwipe, swipeProgress } from '../swipe';

describe('swipeProgress', () => {
  test.each([
    ['half way', 0, 100, 200, 0.5],
    ['further from where it was picked up', 0.25, 100, 200, 0.75],
    ['not past the end', 0, 500, 200, 1],
    ['not before the start', 0, -50, 200, 0],
    ['nowhere before the button has a size', 0.5, 100, 0, 0],
  ])('%s', (_where, start, distance, travel, progress) => {
    // Act & Assert
    expect(swipeProgress(start, distance, travel)).toBe(progress);
  });
});

test.each([[0.89, false], [0.9, true], [1, true]])('letting go at %p finishes the swipe: %p', (progress, finishes) => {
  // Act & Assert
  expect(finishesSwipe(progress)).toBe(finishes);
});
