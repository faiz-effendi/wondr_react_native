import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export default function useScreenStyles(createStyles) {
  const { width: windowWidth, height } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const unit = width / 360;
  const styles = useMemo(() => createStyles(unit), [createStyles, unit]);

  return { width, height, unit, styles };
}
