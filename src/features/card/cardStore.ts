import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { CardStatus } from '@/shared/types';

/** The simulated card. In memory only: it is kept between visits to Card Settings until the session ends. */
const initialState: { status: CardStatus } = { status: 'active' };
type CardState = typeof initialState;

type CardStore = CardState & {
  setCardStatus: (status: CardStatus) => void;
  /** The values right now, for event handlers and flows. In render, select a field instead. */
  getCard: () => CardState;
  /** When the session ends: the next customer starts with an active card. */
  resetCard: () => void;
};

// Immer: a setter changes `state` directly, and Immer makes the new state from that.
export const useCardStore = create<CardStore>()(immer((set, get) => ({
  ...initialState,
  setCardStatus: status => set(state => { state.status = status; }),
  getCard: () => get(),
  resetCard: () => set(state => { Object.assign(state, initialState); }),
})));
