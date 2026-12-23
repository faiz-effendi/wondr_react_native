/** From here on, letting go carries the handle to the end by itself. */
const DONE_AT = 0.9;

/** How far the handle is, from 0 (start) to 1 (end), after moving `distance` from where it was picked up. */
export function swipeProgress(start: number, distance: number, travel: number): number {
  if (travel <= 0) return 0;
  return Math.min(1, Math.max(0, start + distance / travel));
}

/** Whether letting go here finishes the swipe. Before that the handle goes back. */
export const finishesSwipe = (progress: number): boolean => progress >= DONE_AT;
