import { useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import useTimeout from './useTimeout';

export type CopyState = 'idle' | 'copied' | 'failed';

interface CopyOptions {
  /** Announced to screen readers after a successful copy. */
  copiedMessage: string;
  failedMessage: string;
  /** Back to 'idle' after this many milliseconds. */
  resetMs?: number;
}

export default function useCopyToClipboard({ copiedMessage, failedMessage, resetMs = 2000 }: CopyOptions) {
  const [state, setState] = useState<CopyState>('idle');
  const timeout = useTimeout();

  const copy = useCallback(async (text: string) => {
    let ok = false;
    try {
      ok = await Clipboard.setStringAsync(text);
    } catch {
      ok = false;
    }
    setState(ok ? 'copied' : 'failed');
    AccessibilityInfo.announceForAccessibility(ok ? copiedMessage : failedMessage);
    timeout.set(() => setState('idle'), resetMs);
  }, [copiedMessage, failedMessage, resetMs, timeout]);

  const reset = useCallback(() => {
    timeout.clear();
    setState('idle');
  }, [timeout]);

  return { state, copy, reset };
}
