import { afterEach, describe, expect, it } from '@jest/globals';
import { useCardStore } from '../cardStore';

const card = () => useCardStore.getState().getCard();

afterEach(() => useCardStore.getState().resetCard());

describe('useCardStore', () => {
  it('starts with an active card', () => {
    expect(card().status).toBe('active');
  });

  it('makes a new state for a change and leaves the old one alone', () => {
    const before = card();
    useCardStore.getState().setCardStatus('blocked');
    expect(card().status).toBe('blocked');
    expect(before.status).toBe('active');
  });

  it('is active again after a reset, and the setters stay', () => {
    useCardStore.getState().setCardStatus('blocked');
    useCardStore.getState().resetCard();
    expect(card().status).toBe('active');
    useCardStore.getState().setCardStatus('blocked');
    expect(card().status).toBe('blocked');
  });
});
