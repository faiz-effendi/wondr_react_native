import { useWindowDimensions } from 'react-native';

export interface ScreenStyles<T> { width: number; height: number; unit: number; styles: T }

// Every createStyles is defined at module level, so one result per function and unit can serve all instances.
const cache = new WeakMap<object, Map<number, unknown>>();

function stylesFor<T>(createStyles: (u: number) => T, unit: number): T {
  let byUnit = cache.get(createStyles);
  if (!byUnit) {
    byUnit = new Map();
    cache.set(createStyles, byUnit);
  }
  if (!byUnit.has(unit)) byUnit.set(unit, createStyles(unit));
  return byUnit.get(unit) as T;
}

/** Pass a createStyles defined at module level, never one created inside a component. */
export default function useScreenStyles<T>(createStyles: (u: number) => T): ScreenStyles<T> {
  const { width: windowWidth, height } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const unit = width / 360;

  return { width, height, unit, styles: stylesFor(createStyles, unit) };
}
