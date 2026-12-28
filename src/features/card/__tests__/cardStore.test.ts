import { afterEach, describe, expect, test } from '@jest/globals';
import { useCardStore } from '../cardStore';

const card = () => useCardStore.getState().getCard();

afterEach(() => useCardStore.getState().resetCard());

describe('useCardStore', () => {
  test('starts with an active card', () => {
    // Act & Assert
    expect(card().status).toBe('active');
  });

  test('makes a new state for a change and leaves the old one alone', () => {
    // Arrange
    const before = card();

    // Act
    useCardStore.getState().setCardStatus('blocked');

    // Assert
    expect(card().status).toBe('blocked');
    expect(before.status).toBe('active');
  });

  test('is active again after a reset, and the setters stay', () => {
    // Arrange
    useCardStore.getState().setCardStatus('blocked');

    // Act
    useCardStore.getState().resetCard();

    // Assert
    expect(card().status).toBe('active');

    // Act
    useCardStore.getState().setCardStatus('blocked');

    // Assert
    expect(card().status).toBe('blocked');
  });
});
