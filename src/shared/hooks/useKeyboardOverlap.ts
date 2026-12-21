import { useEffect, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';
import type { View } from 'react-native';

const isIos = Platform.OS === 'ios';

/** Height of the part of `ref` the keyboard covers, while `enabled`. */
export default function useKeyboardOverlap(ref: RefObject<ComponentRef<typeof View> | null>, enabled: boolean): number {
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const showEvent = isIos ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = isIos ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, event => {
      const keyboardTop = event.endCoordinates.screenY;
      // Android may already resize the window, so measure what is really covered.
      timer = setTimeout(() => {
        ref.current?.measureInWindow((_x, y, _width, height) => {
          const bottom = y + height;
          const screenBottom = Dimensions.get('screen').height;
          setOverlap(Math.max(0, Math.min(bottom, screenBottom) - keyboardTop));
        });
      }, isIos ? 0 : 80);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      clearTimeout(timer);
      setOverlap(0);
    });
    return () => {
      clearTimeout(timer);
      show.remove();
      hide.remove();
    };
  }, [enabled, ref]);

  return overlap;
}
