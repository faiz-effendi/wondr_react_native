import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useNavigationSession } from './NavigationSession';

interface SessionOnlyProps {
  /** Runs when there is no session while this screen is visible. A covered screen waits until it is visible again. */
  onSignedOut: () => void;
  children: ReactNode;
}

/**
 * Guard for the signed-in screens. The routes are not registered conditionally on purpose: signIn goes on after the
 * session opens (the biometrics step), and a customer call stays on screen when the session ends.
 */
export default function SessionOnly({ onSignedOut, children }: SessionOnlyProps) {
  const { signedIn } = useNavigationSession().authState;
  const expired = useIsFocused() && !signedIn;

  useEffect(() => {
    if (expired) onSignedOut();
  }, [expired, onSignedOut]);

  return signedIn ? children : null;
}
