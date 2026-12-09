import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export interface ScreenStyles<T> { width: number; height: number; unit: number; styles: T }

export default function useScreenStyles<T>(createStyles: (u: number) => T): ScreenStyles<T> {
  const { width: windowWidth, height } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const unit = width / 360;
  const styles = useMemo(() => createStyles(unit), [createStyles, unit]);

  return { width, height, unit, styles };
}
