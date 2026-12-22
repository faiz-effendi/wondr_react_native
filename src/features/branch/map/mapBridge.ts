import type { Coordinates } from '../branches';

/** What the map page tells the app. */
export type MapMessage =
  | { type: 'ready' }
  | { type: 'pinPress'; id: string }
  | { type: 'mapPress' }
  | { type: 'tilesFailed' }
  | { type: 'tilesLoaded' };

/** Null for anything the page is not supposed to send. */
export function parseMapMessage(data: string): MapMessage | null {
  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof message !== 'object' || message === null || !('type' in message)) return null;
  switch (message.type) {
    case 'ready':
    case 'mapPress':
    case 'tilesFailed':
    case 'tilesLoaded':
      return { type: message.type };
    case 'pinPress':
      return 'id' in message && typeof message.id === 'string' ? { type: 'pinPress', id: message.id } : null;
    default:
      return null;
  }
}

/** Only the position: the page needs nothing else. */
const toPoint = ({ latitude, longitude }: Coordinates) => ({ latitude, longitude });

const call = (name: string, ...args: unknown[]) =>
  `window.wondrMap.${name}(${args.map(arg => JSON.stringify(arg)).join(', ')}); true;`;

/** What the app tells the map page: JavaScript for `injectJavaScript`. */
export const mapCommand = {
  setSelected: (id: string | null) => call('setSelected', id),
  setUser: (position: Coordinates | null) => call('setUser', position && toPoint(position)),
  /** Moves the map until the points are in view above `bottom`, the height that the card covers. */
  focus: (points: Coordinates[], bottom: number) => call('focus', points.map(toPoint), bottom),
  reloadTiles: () => call('reloadTiles'),
};
